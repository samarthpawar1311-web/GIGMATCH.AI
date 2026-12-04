import argparse
import json
import math
from pathlib import Path

import joblib
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    brier_score_loss,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler


NUMERIC_FEATURES = [
    "skills_score",
    "experience_score",
    "location_score",
    "availability_score",
    "rating_score",
    "past_performance_score",
]
CATEGORICAL_FEATURES = ["category_id"]
FEATURE_COLUMNS = NUMERIC_FEATURES + CATEGORICAL_FEATURES
LABEL_COLUMN = "completed_successfully"
TIMESTAMP_COLUMN = "outcome_recorded_at"
REQUIRED_COLUMNS = set(FEATURE_COLUMNS + [LABEL_COLUMN, TIMESTAMP_COLUMN])


def validate_training_data(data):
    if data.empty:
        raise ValueError("The training CSV has no labeled rows.")

    if set(data.columns) != REQUIRED_COLUMNS:
        raise ValueError(
            "CSV columns must exactly match the documented template. "
            "Do not include names, contact details, or other personal data."
        )

    validated = data.copy()
    validated[TIMESTAMP_COLUMN] = pd.to_datetime(
        validated[TIMESTAMP_COLUMN], utc=True, errors="coerce"
    )
    if validated[TIMESTAMP_COLUMN].isna().any():
        raise ValueError("Every outcome_recorded_at value must be a valid timestamp.")

    for column in NUMERIC_FEATURES:
        validated[column] = pd.to_numeric(validated[column], errors="coerce")
        if validated[column].isna().any() or not validated[column].map(math.isfinite).all():
            raise ValueError(f"{column} must contain finite numeric values.")
        if not validated[column].between(0, 100).all():
            raise ValueError(f"{column} values must be between 0 and 100.")

    validated["category_id"] = validated["category_id"].astype("string").str.strip()
    if validated["category_id"].isna().any() or validated["category_id"].eq("").any():
        raise ValueError("category_id must be provided for every row.")

    validated[LABEL_COLUMN] = pd.to_numeric(validated[LABEL_COLUMN], errors="coerce")
    if validated[LABEL_COLUMN].isna().any() or not validated[LABEL_COLUMN].isin([0, 1]).all():
        raise ValueError("completed_successfully must contain only 0 or 1 labels.")
    if validated[LABEL_COLUMN].nunique() != 2:
        raise ValueError("Training data must include both successful and unsuccessful outcomes.")

    return validated


def chronological_split(data, test_fraction=0.2):
    ordered = data.sort_values(TIMESTAMP_COLUMN, kind="mergesort").reset_index(drop=True)
    timestamps = ordered[TIMESTAMP_COLUMN].drop_duplicates().reset_index(drop=True)
    split_index = int(len(timestamps) * (1 - test_fraction))
    if split_index < 1 or len(timestamps) - split_index < 1:
        raise ValueError("Not enough labeled rows for a chronological train/test split.")

    test_start = timestamps.iloc[split_index]
    train_data = ordered[ordered[TIMESTAMP_COLUMN] < test_start]
    test_data = ordered[ordered[TIMESTAMP_COLUMN] >= test_start]
    if train_data[LABEL_COLUMN].nunique() != 2 or test_data[LABEL_COLUMN].nunique() != 2:
        raise ValueError(
            "Both time-based splits must contain successful and unsuccessful outcomes. "
            "More labeled history is needed for an honest evaluation."
        )

    return train_data, test_data


def build_pipeline():
    preprocessing = ColumnTransformer(
        transformers=[
            ("numeric", StandardScaler(), NUMERIC_FEATURES),
            ("category", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL_FEATURES),
        ]
    )
    return Pipeline(
        steps=[
            ("preprocessing", preprocessing),
            ("classifier", LogisticRegression(max_iter=1000)),
        ]
    )


def fit_and_evaluate(data):
    validated = validate_training_data(data)
    train_data, test_data = chronological_split(validated)
    model = build_pipeline()
    model.fit(train_data[FEATURE_COLUMNS], train_data[LABEL_COLUMN])

    actual = test_data[LABEL_COLUMN]
    probabilities = model.predict_proba(test_data[FEATURE_COLUMNS])[:, 1]
    predictions = model.predict(test_data[FEATURE_COLUMNS])
    metrics = {
        "accuracy": float(accuracy_score(actual, predictions)),
        "precision": float(precision_score(actual, predictions, zero_division=0)),
        "recall": float(recall_score(actual, predictions, zero_division=0)),
        "f1": float(f1_score(actual, predictions, zero_division=0)),
        "roc_auc": float(roc_auc_score(actual, probabilities)),
        "brier_score": float(brier_score_loss(actual, probabilities)),
    }
    return model, metrics, train_data, test_data


def train_from_csv(data_path, model_path):
    csv_path = Path(data_path)
    if not csv_path.is_file():
        raise ValueError(f"Training CSV not found: {csv_path}")

    model, metrics, train_data, test_data = fit_and_evaluate(pd.read_csv(csv_path))
    output_path = Path(model_path)
    output_path.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "model": model,
            "features": FEATURE_COLUMNS,
            "label": LABEL_COLUMN,
            "metrics": metrics,
            "train_rows": len(train_data),
            "test_rows": len(test_data),
            "train_through": train_data[TIMESTAMP_COLUMN].max().isoformat(),
            "test_from": test_data[TIMESTAMP_COLUMN].min().isoformat(),
        },
        output_path,
    )
    return output_path, metrics, len(train_data), len(test_data)


def main():
    parser = argparse.ArgumentParser(
        description="Train and evaluate an offline gig-completion model from labeled CSV data."
    )
    parser.add_argument("--data", required=True, help="Path to a labeled training CSV.")
    parser.add_argument(
        "--output",
        default="ml/models/completion_model.joblib",
        help="Path for the trained model artifact.",
    )
    args = parser.parse_args()

    try:
        output_path, metrics, train_rows, test_rows = train_from_csv(args.data, args.output)
    except ValueError as error:
        parser.error(str(error))

    print(
        json.dumps(
            {
                "model_artifact": str(output_path),
                "train_rows": train_rows,
                "test_rows": test_rows,
                "metrics": metrics,
                "notice": "Offline experiment only; not connected to candidate ranking or hiring decisions.",
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()

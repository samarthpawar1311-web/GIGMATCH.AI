import argparse
import csv
import json
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import train_test_split

DEFAULT_DATA_PATH = Path(__file__).resolve().parent / "data" / "chatbox_intent_training.csv"
DEFAULT_EXPORT_PATH = Path(__file__).resolve().parent.parent / "backend" / "server" / "ml" / "intent_model.json"


def load_intent_dataset(csv_path):
    texts, labels = [], []
    with open(csv_path, "r", encoding="utf-8") as handle:
        reader = csv.DictReader(handle)
        for row in reader:
            text = (row.get("text") or "").strip()
            intent = (row.get("intent") or "").strip()
            if text and intent:
                texts.append(text)
                labels.append(intent)
    if len(texts) < 16:
        raise ValueError("Dataset must contain at least 16 labeled chatbox examples.")
    return texts, labels


def train_and_export(data_path, export_path, test_size=0.2, random_state=42):
    texts, labels = load_intent_dataset(data_path)
    x_train, x_test, y_train, y_test = train_test_split(
        texts, labels, test_size=test_size, random_state=random_state, stratify=labels
    )

    vectorizer = TfidfVectorizer(
        lowercase=True,
        ngram_range=(1, 2),
        sublinear_tf=True,
        token_pattern=r"(?u)[\w+#.]{2,}",
    )
    x_train_vec = vectorizer.fit_transform(x_train)
    x_test_vec = vectorizer.transform(x_test)

    clf = LogisticRegression(max_iter=1000, C=4.0, random_state=random_state)
    clf.fit(x_train_vec, y_train)
    y_pred = clf.predict(x_test_vec)

    metrics = {
        "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
        "macro_f1": round(float(f1_score(y_test, y_pred, average="macro")), 4),
        "train_samples": len(x_train),
        "test_samples": len(x_test),
    }

    # Refit on full dataset before exporting production weights
    full_vec = vectorizer.fit_transform(texts)
    clf.fit(full_vec, labels)

    vocab = {term: int(idx) for term, idx in vectorizer.vocabulary_.items()}
    idf = [float(v) for v in vectorizer.idf_]
    artifact = {
        "modelType": "tfidf_logistic_regression",
        "classes": [str(c) for c in clf.classes_],
        "vocabulary": vocab,
        "idf": idf,
        "weights": [[float(w) for w in row] for row in clf.coef_],
        "intercepts": [float(b) for b in clf.intercept_],
        "metrics": metrics,
    }

    export_path = Path(export_path)
    export_path.parent.mkdir(parents=True, exist_ok=True)
    export_path.write_text(json.dumps(artifact, ensure_ascii=False, indent=2), encoding="utf-8")
    return metrics


def main():
    parser = argparse.ArgumentParser(description="Train and export chatbox TF-IDF + Logistic Regression intent model.")
    parser.add_argument("--data", type=Path, default=DEFAULT_DATA_PATH)
    parser.add_argument("--out", type=Path, default=DEFAULT_EXPORT_PATH)
    args = parser.parse_args()
    metrics = train_and_export(args.data, args.out)
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()

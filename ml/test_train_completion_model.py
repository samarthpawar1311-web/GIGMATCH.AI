import unittest

import pandas as pd

from train_completion_model import (
    FEATURE_COLUMNS,
    LABEL_COLUMN,
    REQUIRED_COLUMNS,
    TIMESTAMP_COLUMN,
    chronological_split,
    fit_and_evaluate,
    validate_training_data,
)


def make_test_data(row_count=20):
    rows = []
    for index in range(row_count):
        row = {
            TIMESTAMP_COLUMN: f"2025-01-{index + 1:02d}T00:00:00Z",
            "category_id": "it_software" if index % 2 == 0 else "general",
            "skills_score": 60 + index,
            "experience_score": 55 + index,
            "location_score": 70 + index,
            "availability_score": 65 + index,
            "rating_score": 60 + index,
            "past_performance_score": 50 + index,
            LABEL_COLUMN: index % 2,
        }
        rows.append(row)
    return pd.DataFrame(rows, columns=sorted(REQUIRED_COLUMNS))


class TrainingDataTests(unittest.TestCase):
    def test_requires_exact_schema_and_rejects_personal_columns(self):
        data = make_test_data()
        data["phone_number"] = "not-used"
        with self.assertRaisesRegex(ValueError, "exactly match"):
            validate_training_data(data)

    def test_rejects_scores_outside_the_documented_range(self):
        data = make_test_data()
        data.loc[0, "skills_score"] = 101
        with self.assertRaisesRegex(ValueError, "between 0 and 100"):
            validate_training_data(data)

    def test_split_keeps_latest_outcomes_for_testing(self):
        validated = validate_training_data(make_test_data())
        train_data, test_data = chronological_split(validated)
        self.assertLess(train_data[TIMESTAMP_COLUMN].max(), test_data[TIMESTAMP_COLUMN].min())
        self.assertEqual(len(test_data), 4)

    def test_split_does_not_separate_rows_with_the_same_timestamp(self):
        data = make_test_data()
        data.loc[16, TIMESTAMP_COLUMN] = data.loc[15, TIMESTAMP_COLUMN]
        validated = validate_training_data(data)
        train_data, test_data = chronological_split(validated)
        self.assertFalse(
            set(train_data[TIMESTAMP_COLUMN]).intersection(test_data[TIMESTAMP_COLUMN])
        )

    def test_model_training_returns_held_out_metrics(self):
        model, metrics, train_data, test_data = fit_and_evaluate(make_test_data())
        self.assertEqual(len(train_data), 16)
        self.assertEqual(len(test_data), 4)
        self.assertEqual(set(metrics), {"accuracy", "precision", "recall", "f1", "roc_auc", "brier_score"})
        self.assertEqual(set(model.classes_), {0, 1})
        self.assertTrue(all(0 <= value <= 1 for value in metrics.values()))
        self.assertEqual(len(FEATURE_COLUMNS), 7)


if __name__ == "__main__":
    unittest.main()

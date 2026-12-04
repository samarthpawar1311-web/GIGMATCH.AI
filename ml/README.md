# Offline gig-completion model training

This is an experimental, training-only pipeline. It does not change the app's six-factor matcher, expose predictions in the UI, or make hiring decisions.

## Dataset

Start with `ml/data/completion_training_template.csv`. Each row must represent one candidate–job match and its eventual outcome. The six factor scores must be snapshots from before the gig began. In particular, past performance may include only history available at that time.

`completed_successfully` must be `1` for a consistently defined successful completion and `0` for an observed unsuccessful outcome. Do not label missing or not-yet-completed gigs as failures. `outcome_recorded_at` is used only for a chronological holdout split; it is not a model feature.

The CSV must contain exactly the template columns. Do not add names, phone numbers, emails, IDs, gender, age, religion, caste, photos, or other personal data. Keep real datasets outside source control; `ml/data/private/` and files ending in `.local.csv` are ignored by Git.

## Train and evaluate

Install the isolated Python dependencies:

```powershell
python -m pip install -r ml/requirements.txt
```

Train from a real labeled CSV:

```powershell
python ml/train_completion_model.py --data "C:\path\to\completion_training.csv"
```

The script uses logistic regression, reserves the latest 20% of outcomes for testing, and reports accuracy, precision, recall, F1, ROC AUC, and Brier score. Both the earlier training split and later test split must include successful and unsuccessful outcomes. The model artifact is written to `ml/models/completion_model.joblib` and is ignored by Git.

No artifact or prediction is created from the header-only template. Small or unrepresentative datasets can produce misleading metrics; review data quality and fairness before considering any use. The artifact is not connected to the app and must not be used to automatically rank, reject, or hire candidates.

## Tests

Run the pipeline's unit tests with:

```powershell
python -m unittest discover -s ml -p "test_*.py"
```

Tests use deterministic in-memory fixtures to verify pipeline behavior; they are not training data and no model artifact is saved.

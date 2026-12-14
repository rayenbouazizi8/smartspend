# SmartSpend ML

Expense categorization model used by the FastAPI backend.

## Results

| Metric | Value |
|---|---|
| Validation accuracy (stratified 80/20, seed 42) | **90.48%** |
| Validation macro F1 | **90.09%** |
| 5-fold CV accuracy | 89.96% ± 0.69 |
| 5-fold CV macro F1 | 89.65% ± 0.84 |
| Baseline (always "Groceries") | 14.2% |
| Recommended review threshold | 0.50 |

At the 0.50 threshold, about 96% of predictions are accepted automatically and are 92.4% accurate. The 4% that get flagged for review are right only 42% of the time, so asking the user is worth it.

## Model

- **Input:** `clean_description` (lowercase, whitespace collapsed), `amount` (positive USD), `month`, `day`
- **Text:** TF-IDF, unigrams and bigrams
- **Numbers:** StandardScaler
- **Classifier:** Logistic Regression (`max_iter=1000`)
- **Library:** scikit-learn **1.6.1**, which must match `backend/requirements.txt`
- **Final model:** refit on all 8,400 labelled rows after validation

## Key finding: label noise

About **10% of training labels disagree** with the usual category for the same merchant (for example, `LYFT RIDE` labelled *Shopping*). **88% of validation errors are such rows**: the model predicted the merchant's usual category and the label said something else.

So ~90% accuracy is close to the ceiling on this synthetic dataset. A more complex model would mostly learn the noise. Better gains will come from real user corrections, which the app stores.

## Reproduce

1. Open `notebooks/smartspend_ml.ipynb` in Google Colab (*File → Open notebook → GitHub*).
2. Run all cells. The first cell installs scikit-learn 1.6.1 and restarts once; run all again.
3. Upload `train.csv`, `test.csv` and `sample_submission.csv` when asked, or put them in `ml/data/`.
4. Download `smartspend_model.joblib` and `model_info.json` into `ml/models/`.

## Data

Synthetic Kaggle dataset: 8,400 labelled training rows and 3,600 unlabelled test rows, 10 categories. The raw CSVs are **not committed** (`ml/data/` is git-ignored); download them from Kaggle.

| Column | Used |
|---|---|
| `transaction_id` | no (ID) |
| `date` | yes → `month`, `day` |
| `description` | yes → `clean_description` |
| `amount` | yes |
| `day_of_week` | no: the app does not receive it, and it can be derived from the date |
| `category` | label |

## Limits

- Trained on **positive USD expenses only**. Income, refunds and other currencies are not sent to the model.
- Synthetic data: accuracy on real bank descriptions is unknown until measured with user corrections.

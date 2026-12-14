# Transaction CSV format

Example: `ml/sample_data/example_transactions.csv` (synthetic data only).

| Column | Required | Format | Example |
|---|---|---|---|
| `date` | yes | `YYYY-MM-DD` | `2026-11-03` |
| `description` | yes | text, 1–255 characters, at least one letter or digit | `UBER *TRIP 8823` |
| `amount` | yes | decimal number with `.` as decimal separator, signed | `-18.40` |
| `currency` | no (defaults to `USD`) | ISO 4217 code | `USD` |

## Sign convention

**Expenses are negative, income is positive**, as on most bank statements.

| Amount | Meaning | Categorization |
|---|---|---|
| `< 0` | expense | `abs(amount)` is sent to the model |
| `> 0` | income or refund | category `Income`, not sent to the model |
| `0` | invalid | row rejected |

The prediction API (`/api/predict`) takes the **positive expense amount**, which is how the model was trained. The conversion happens in the import step.

Column names can differ in a bank's export: the import screen (stage 5) lets the user map their columns to these four.

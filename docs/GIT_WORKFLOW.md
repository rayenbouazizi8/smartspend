# Working together on GitHub

Two developers, one repo:

| Area | Owner | Folders |
|---|---|---|
| ML and backend | ML developer | `ml/`, `backend/`, `docs/` |
| UI/UX and frontend | UI/UX developer | `frontend/` |

The API contract in `docs/ARCHITECTURE.md` is the boundary. Change it only after agreeing together.

## First push (once)

```bash
cd smartspend
git checkout -b feature/stage-1-integration
git add .
git status            # check: no .env, no CSVs from ml/data/, no node_modules
git commit -m "Stage 1: FastAPI app, model service, React shell, ML notebook"
git push -u origin feature/stage-1-integration
```

Then open a pull request on GitHub into `main`, and ask your partner to review and merge it.

## Day to day

```bash
git checkout main
git pull
git checkout -b feature/<short-name>     # e.g. feature/transactions-table
# ... work, commit often ...
git push -u origin feature/<short-name>
```

Open a pull request. The other person reviews before merging. Never push straight to `main`.

Branch names: `feature/...` for new work, `fix/...` for bugs, `docs/...` for documentation, `ml/...` for model work.

## Updating the model

1. Retrain in Colab with `ml/notebooks/smartspend_ml.ipynb`.
2. Replace `ml/models/smartspend_model.joblib` and `ml/models/model_info.json`.
3. Run `pytest` in `backend/`.
4. Commit both files together on an `ml/...` branch, with the new metrics in the PR description.

The `.joblib` file is about 1 MB, which is fine for normal git. If it grows past 50 MB, switch to Git LFS.

## Saving the Colab notebook to GitHub

In Colab: **File → Save a copy in GitHub**, choose the repo and your branch, path `ml/notebooks/smartspend_ml.ipynb`. Untick "Include a link to Colaboratory" if you want a clean diff.

## Never commit

- `.env` files (use `.env.example`)
- Kaggle CSVs or any real bank export
- `node_modules/`, `.venv/`, `__pycache__/`

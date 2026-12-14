import { useEffect, useState, type FormEvent } from "react";
import { api, ApiError } from "../lib/api";
import { CATEGORY_NAMES } from "../lib/categories";
import { formatCurrency, formatPercent, todayIso } from "../lib/format";
import type { Prediction } from "../lib/types";
import Alert from "../components/ui/Alert";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import CategoryBadge from "../components/ui/CategoryBadge";
import ConfidenceMeter from "../components/ui/ConfidenceMeter";
import PageHeader from "../components/ui/PageHeader";

/** Synthetic example inputs. The category always comes from the model. */
const EXAMPLES = [
  { description: "NETFLIX.COM MONTHLY", amount: "15.49" },
  { description: "UBER *TRIP 8823", amount: "18.40" },
  { description: "Whole Foods Market #102", amount: "86.12" },
  { description: "Shell Oil 4521", amount: "52.30" },
  { description: "Planet Fitness membership", amount: "24.99" },
];

interface FormState {
  description: string;
  amount: string;
  date: string;
}

interface HistoryEntry {
  id: number;
  prediction: Prediction;
  finalCategory: string;
}

const inputClass =
  "mt-1.5 block w-full rounded-lg border-0 bg-white px-3 py-2.5 text-sm text-ink-900 ring-1 ring-inset ring-ink-300 placeholder:text-ink-500 focus:ring-2 focus:ring-brand-500 focus:outline-none";

function validate(form: FormState): string | null {
  if (!/[\p{L}\p{N}]/u.test(form.description)) return "Enter a description with letters or digits.";
  const amount = Number(form.amount);
  if (!Number.isFinite(amount) || amount <= 0) return "Enter an expense amount greater than 0.";
  if (!form.date) return "Choose a date.";
  return null;
}

export default function CategorizePage() {
  const [form, setForm] = useState<FormState>({ description: "", amount: "", date: todayIso() });
  const [threshold, setThreshold] = useState(0.6);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [current, setCurrent] = useState<HistoryEntry | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    api
      .modelInfo()
      .then((info) => setThreshold(info.confidence_threshold))
      .catch(() => undefined); // threshold falls back to the default shown above
  }, []);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validate(form);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const prediction = await api.predict({
        description: form.description.trim(),
        amount: Number(form.amount),
        date: form.date,
        currency: "USD",
      });
      const entry: HistoryEntry = {
        id: Date.now(),
        prediction,
        finalCategory: prediction.predicted_category,
      };
      setCurrent(entry);
      setHistory((prev) => [entry, ...prev].slice(0, 10));
    } catch (err) {
      setError(err instanceof ApiError ? err.details.join(" · ") || err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  }

  function overrideCategory(category: string) {
    if (!current) return;
    const updated = { ...current, finalCategory: category };
    setCurrent(updated);
    setHistory((prev) => prev.map((h) => (h.id === updated.id ? updated : h)));
  }

  const p = current?.prediction;
  const overridden = current && current.finalCategory !== current.prediction.predicted_category;

  return (
    <>
      <PageHeader
        title="Categorize an expense"
        description="Send one USD expense to the trained logistic regression model and review its prediction."
      />

      <div className="grid gap-6 lg:grid-cols-5">
        <Card title="Expense details" className="lg:col-span-2">
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label htmlFor="description" className="text-sm font-medium text-ink-700">
                Merchant or description
              </label>
              <input
                id="description"
                className={inputClass}
                value={form.description}
                maxLength={255}
                placeholder="e.g. UBER *TRIP 8823"
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="amount" className="text-sm font-medium text-ink-700">
                  Amount (USD)
                </label>
                <input
                  id="amount"
                  className={`${inputClass} tabular`}
                  inputMode="decimal"
                  value={form.amount}
                  placeholder="18.40"
                  onChange={(e) => setForm({ ...form, amount: e.target.value })}
                />
              </div>
              <div>
                <label htmlFor="date" className="text-sm font-medium text-ink-700">
                  Date
                </label>
                <input
                  id="date"
                  type="date"
                  className={inputClass}
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                />
              </div>
            </div>

            {error && <Alert tone="error" title="Could not categorize">{error}</Alert>}

            <Button type="submit" loading={loading} className="w-full">
              Predict category
            </Button>
          </form>

          <div className="mt-6 border-t border-ink-100 pt-4">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-500">Try an example</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {EXAMPLES.map((ex) => (
                <button
                  key={ex.description}
                  type="button"
                  onClick={() => setForm({ ...form, ...ex })}
                  className="rounded-full bg-ink-100 px-3 py-1 text-xs text-ink-700 hover:bg-ink-300/60"
                >
                  {ex.description}
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card title="Prediction" className="lg:col-span-3" description={p ? undefined : "Results appear here."}>
          {!p || !current ? (
            <div className="grid h-48 place-items-center rounded-xl border border-dashed border-ink-300 text-sm text-ink-500">
              Submit an expense to see the model's prediction.
            </div>
          ) : (
            <div className="space-y-5" aria-live="polite">
              <div className="flex flex-wrap items-center gap-3">
                <CategoryBadge category={current.finalCategory} size="lg" />
                <span className="text-xs text-ink-500">
                  {overridden ? "Set by you" : "Predicted by model"}
                </span>
              </div>

              <ConfidenceMeter confidence={p.confidence} threshold={threshold} />

              {p.needs_review && !overridden && (
                <Alert tone="warning" title="Please confirm this category">
                  The model is not confident about this expense. Pick the right category below.
                </Alert>
              )}

              {p.alternatives.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-ink-700">Next most likely</h3>
                  <ul className="mt-2 space-y-2">
                    {p.alternatives.map((alt) => (
                      <li key={alt.category} className="flex items-center justify-between gap-3">
                        <CategoryBadge category={alt.category} />
                        <span className="tabular text-sm text-ink-500">
                          {formatPercent(alt.probability, 1)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div>
                <label htmlFor="override" className="text-sm font-medium text-ink-700">
                  Category
                </label>
                <select
                  id="override"
                  className={inputClass}
                  value={current.finalCategory}
                  onChange={(e) => overrideCategory(e.target.value)}
                >
                  {CATEGORY_NAMES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                      {c === p.predicted_category ? " (model)" : ""}
                    </option>
                  ))}
                </select>
                <p className="mt-1.5 text-xs text-ink-500">
                  Corrections stay in this session until transactions are saved (stage 5).
                </p>
              </div>

              <details className="rounded-lg bg-ink-50 px-3 py-2 text-xs text-ink-700">
                <summary className="cursor-pointer font-medium">Model input</summary>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono">
                  <dt>clean_description</dt>
                  <dd>"{p.clean_description}"</dd>
                  <dt>amount</dt>
                  <dd>{p.amount}</dd>
                  <dt>month / day</dt>
                  <dd>
                    {Number(p.date.slice(5, 7))} / {Number(p.date.slice(8, 10))}
                  </dd>
                </dl>
              </details>
            </div>
          )}
        </Card>
      </div>

      {history.length > 0 && (
        <Card title="This session" className="mt-6" description="Last 10 predictions, not saved.">
          <div className="-mx-5 overflow-x-auto sm:-mx-6">
            <table className="min-w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-ink-500">
                <tr>
                  <th scope="col" className="px-5 py-2 font-medium sm:px-6">Date</th>
                  <th scope="col" className="px-3 py-2 font-medium">Description</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Amount</th>
                  <th scope="col" className="px-3 py-2 font-medium">Category</th>
                  <th scope="col" className="px-5 py-2 text-right font-medium sm:px-6">Confidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-100">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="tabular whitespace-nowrap px-5 py-2.5 text-ink-500 sm:px-6">
                      {h.prediction.date}
                    </td>
                    <td className="px-3 py-2.5">{h.prediction.description}</td>
                    <td className="tabular px-3 py-2.5 text-right">
                      {formatCurrency(h.prediction.amount)}
                    </td>
                    <td className="px-3 py-2.5">
                      <CategoryBadge category={h.finalCategory} />
                    </td>
                    <td
                      className={`tabular px-5 py-2.5 text-right sm:px-6 ${
                        h.prediction.needs_review ? "text-red-700" : "text-ink-700"
                      }`}
                    >
                      {formatPercent(h.prediction.confidence)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </>
  );
}

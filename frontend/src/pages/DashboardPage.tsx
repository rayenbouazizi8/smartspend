import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api, ApiError } from "../lib/api";
import { formatPercent } from "../lib/format";
import type { HealthStatus, ModelInfo } from "../lib/types";
import Alert from "../components/ui/Alert";
import Card from "../components/ui/Card";
import PageHeader from "../components/ui/PageHeader";
import PlannedFeature from "../components/ui/PlannedFeature";

function StatusDot({ ok }: { ok: boolean }) {
  return (
    <span
      className={`inline-block size-2.5 rounded-full ${ok ? "bg-emerald-500" : "bg-red-500"}`}
      aria-hidden="true"
    />
  );
}

export default function DashboardPage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [model, setModel] = useState<ModelInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .health()
      .then(async (h) => {
        setHealth(h);
        if (h.model_loaded) setModel(await api.modelInfo());
      })
      .catch((err: unknown) =>
        setError(err instanceof ApiError ? err.message : "Could not reach the API."),
      );
  }, []);

  const metricValue = (key: string) => {
    const value = model?.metadata[key];
    return typeof value === "number" ? formatPercent(value > 1 ? value / 100 : value, 2) : null;
  };
  const accuracy = metricValue("accuracy") ?? metricValue("validation_accuracy");
  const macroF1 = metricValue("macro_f1") ?? metricValue("validation_macro_f1");

  return (
    <>
      <PageHeader
        title="Overview"
        description="Spending totals, trends and budgets will appear here once transactions are imported."
      />

      {error && (
        <div className="mb-6">
          <Alert tone="error" title="Backend unavailable">
            {error} Start it with <code className="font-mono">uvicorn app.main:app --reload</code>{" "}
            in the backend folder.
          </Alert>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="API status">
          {health ? (
            <dl className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-ink-500">Server</dt>
                <dd className="flex items-center gap-2 font-medium">
                  <StatusDot ok /> Running
                </dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-ink-500">Model</dt>
                <dd className="flex items-center gap-2 font-medium">
                  <StatusDot ok={health.model_loaded} />
                  {health.model_loaded ? "Loaded" : "Not loaded"}
                </dd>
              </div>
              {health.model_error && <Alert tone="error">{health.model_error}</Alert>}
            </dl>
          ) : (
            !error && <p className="text-sm text-ink-500">Checking…</p>
          )}
        </Card>

        <Card
          title="Categorization model"
          action={
            <Link to="/categorize" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              Try it →
            </Link>
          }
        >
          {model ? (
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-ink-500">Algorithm</dt>
                <dd className="font-medium">{model.algorithm}</dd>
              </div>
              <div>
                <dt className="text-ink-500">Categories</dt>
                <dd className="tabular font-medium">{model.categories.length}</dd>
              </div>
              {accuracy && (
                <div>
                  <dt className="text-ink-500">Validation accuracy</dt>
                  <dd className="tabular font-medium">{accuracy}</dd>
                </div>
              )}
              {macroF1 && (
                <div>
                  <dt className="text-ink-500">Validation macro F1</dt>
                  <dd className="tabular font-medium">{macroF1}</dd>
                </div>
              )}
              <div>
                <dt className="text-ink-500">Review threshold</dt>
                <dd className="tabular font-medium">{formatPercent(model.confidence_threshold)}</dd>
              </div>
              <div>
                <dt className="text-ink-500">scikit-learn</dt>
                <dd className="tabular font-medium">
                  {model.runtime_sklearn_version}
                  <span className="text-ink-500"> (trained {model.trained_sklearn_version})</span>
                </dd>
              </div>
              {model.warnings.length > 0 && (
                <div className="col-span-2">
                  <Alert tone="warning" title="Model warnings">
                    <ul className="list-disc pl-4">
                      {model.warnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </Alert>
                </div>
              )}
            </dl>
          ) : (
            <p className="text-sm text-ink-500">
              {health && !health.model_loaded ? "Model unavailable." : "Loading…"}
            </p>
          )}
        </Card>
      </div>

      <div className="mt-6">
        <PlannedFeature
          stage={6}
          summary="The financial dashboard is calculated from your stored transactions. No placeholder numbers are shown until real data exists."
          items={[
            "Total spending and income",
            "Spending this month",
            "Spending by category",
            "Monthly trend chart",
            "Recent transactions",
            "Budget progress",
          ]}
        />
      </div>
    </>
  );
}

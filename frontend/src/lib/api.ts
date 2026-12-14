import type {
  BatchPrediction,
  ExpenseInput,
  HealthStatus,
  ModelInfo,
  Prediction,
} from "./types";

const BASE_URL = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export class ApiError extends Error {
  readonly status: number;
  readonly details: string[];

  constructor(message: string, status: number, details: string[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

interface ValidationIssue {
  loc?: (string | number)[];
  msg?: string;
}

/** Turn FastAPI / Pydantic error bodies into readable messages. */
export function describeError(body: unknown): string[] {
  if (!body || typeof body !== "object" || !("detail" in body)) return [];
  const detail = (body as { detail: unknown }).detail;
  if (typeof detail === "string") return [detail];
  if (Array.isArray(detail)) {
    return detail.map((issue: ValidationIssue) => {
      const field = issue.loc?.filter((p) => p !== "body").join(".") ?? "";
      const msg = (issue.msg ?? "Invalid value").replace(/^Value error, /, "");
      return field ? `${field}: ${msg}` : msg;
    });
  }
  return [];
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError(
      "Cannot reach the SmartSpend API. Is the backend running on port 8000?",
      0,
    );
  }

  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const details = describeError(body);
    const fallback =
      response.status === 503
        ? "The categorization model is not loaded on the server."
        : `Request failed (${response.status}).`;
    throw new ApiError(details[0] ?? fallback, response.status, details);
  }
  return (await response.json()) as T;
}

export const api = {
  health: () => request<HealthStatus>("/api/health"),
  modelInfo: () => request<ModelInfo>("/api/model"),
  predict: (expense: ExpenseInput) =>
    request<Prediction>("/api/predict", { method: "POST", body: JSON.stringify(expense) }),
  predictBatch: (transactions: ExpenseInput[]) =>
    request<BatchPrediction>("/api/predict/batch", {
      method: "POST",
      body: JSON.stringify({ transactions }),
    }),
};

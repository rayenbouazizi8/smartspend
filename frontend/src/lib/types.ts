export const CATEGORY_NAMES = [
  "Food & Dining",
  "Groceries",
  "Transportation",
  "Shopping",
  "Entertainment",
  "Bills & Utilities",
  "Health & Fitness",
  "Travel",
  "Subscriptions",
  "Miscellaneous",
] as const;

export type Category = (typeof CATEGORY_NAMES)[number];

export interface ExpenseInput {
  description: string;
  /** Positive USD amount of the expense. */
  amount: number;
  /** ISO date, YYYY-MM-DD */
  date: string;
  currency: "USD";
}

export interface CategoryScore {
  category: string;
  probability: number;
}

export interface Prediction {
  description: string;
  clean_description: string;
  amount: number;
  currency: string;
  date: string;
  predicted_category: string;
  confidence: number;
  needs_review: boolean;
  alternatives: CategoryScore[];
}

export interface BatchPrediction {
  predictions: Prediction[];
  confidence_threshold: number;
  needs_review_count: number;
}

export interface HealthStatus {
  status: "ok" | "degraded";
  model_loaded: boolean;
  model_error: string | null;
}

export interface ModelInfo {
  algorithm: string;
  categories: string[];
  confidence_threshold: number;
  trained_sklearn_version: string;
  runtime_sklearn_version: string;
  warnings: string[];
  metadata: Record<string, unknown>;
}

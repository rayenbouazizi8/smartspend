import { CATEGORY_NAMES, type Category } from "./types";

interface CategoryStyle {
  /** Classes for a soft badge */
  badge: string;
  /** Classes for a solid swatch / bar */
  swatch: string;
  /** Hex for charts (Recharts) */
  hex: string;
}

// Full class strings so Tailwind can see them at build time.
const STYLES: Record<Category, CategoryStyle> = {
  "Food & Dining": { badge: "bg-orange-50 text-orange-700 ring-orange-200", swatch: "bg-orange-500", hex: "#f97316" },
  Groceries: { badge: "bg-lime-50 text-lime-700 ring-lime-200", swatch: "bg-lime-500", hex: "#84cc16" },
  Transportation: { badge: "bg-sky-50 text-sky-700 ring-sky-200", swatch: "bg-sky-500", hex: "#0ea5e9" },
  Shopping: { badge: "bg-pink-50 text-pink-700 ring-pink-200", swatch: "bg-pink-500", hex: "#ec4899" },
  Entertainment: { badge: "bg-violet-50 text-violet-700 ring-violet-200", swatch: "bg-violet-500", hex: "#8b5cf6" },
  "Bills & Utilities": { badge: "bg-amber-50 text-amber-800 ring-amber-200", swatch: "bg-amber-500", hex: "#f59e0b" },
  "Health & Fitness": { badge: "bg-emerald-50 text-emerald-700 ring-emerald-200", swatch: "bg-emerald-500", hex: "#10b981" },
  Travel: { badge: "bg-cyan-50 text-cyan-700 ring-cyan-200", swatch: "bg-cyan-500", hex: "#06b6d4" },
  Subscriptions: { badge: "bg-indigo-50 text-indigo-700 ring-indigo-200", swatch: "bg-indigo-500", hex: "#6366f1" },
  Miscellaneous: { badge: "bg-slate-100 text-slate-700 ring-slate-200", swatch: "bg-slate-500", hex: "#64748b" },
};

const FALLBACK: CategoryStyle = STYLES.Miscellaneous;

export function isCategory(value: string): value is Category {
  return (CATEGORY_NAMES as readonly string[]).includes(value);
}

export function categoryStyle(name: string): CategoryStyle {
  return isCategory(name) ? STYLES[name] : FALLBACK;
}

export { CATEGORY_NAMES };

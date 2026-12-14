import { categoryStyle } from "../../lib/categories";

interface CategoryBadgeProps {
  category: string;
  size?: "sm" | "lg";
}

export default function CategoryBadge({ category, size = "sm" }: CategoryBadgeProps) {
  const style = categoryStyle(category);
  const sizing = size === "lg" ? "px-3 py-1.5 text-base" : "px-2 py-0.5 text-xs";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium ring-1 ring-inset ${style.badge} ${sizing}`}
    >
      <span className={`size-2 rounded-full ${style.swatch}`} aria-hidden="true" />
      {category}
    </span>
  );
}

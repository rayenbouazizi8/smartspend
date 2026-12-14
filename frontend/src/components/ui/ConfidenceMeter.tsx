import { confidenceLevel, formatPercent } from "../../lib/format";

const LEVEL_STYLE = {
  high: { bar: "bg-emerald-500", text: "text-emerald-700", label: "High confidence" },
  medium: { bar: "bg-amber-500", text: "text-amber-700", label: "Moderate confidence" },
  low: { bar: "bg-red-500", text: "text-red-700", label: "Low confidence" },
} as const;

interface ConfidenceMeterProps {
  confidence: number;
  threshold: number;
}

export default function ConfidenceMeter({ confidence, threshold }: ConfidenceMeterProps) {
  const level = confidenceLevel(confidence, threshold);
  const style = LEVEL_STYLE[level];
  return (
    <div>
      <div className="flex items-baseline justify-between text-sm">
        <span className={`font-medium ${style.text}`}>{style.label}</span>
        <span className="tabular font-semibold text-ink-900">{formatPercent(confidence, 1)}</span>
      </div>
      <div
        className="relative mt-2 h-2.5 rounded-full bg-ink-100"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(confidence * 100)}
        aria-label="Model confidence"
      >
        <div
          className={`h-full rounded-full transition-all ${style.bar}`}
          style={{ width: `${confidence * 100}%` }}
        />
        <div
          className="absolute -top-1 h-4.5 w-0.5 bg-ink-700"
          style={{ left: `${threshold * 100}%` }}
          title={`Review threshold ${formatPercent(threshold)}`}
        />
      </div>
      <p className="mt-1.5 text-xs text-ink-500">
        Marker shows the review threshold ({formatPercent(threshold)}).
      </p>
    </div>
  );
}

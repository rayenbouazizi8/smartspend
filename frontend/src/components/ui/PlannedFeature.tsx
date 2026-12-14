import Card from "./Card";

interface PlannedFeatureProps {
  stage: number;
  summary: string;
  items: string[];
}

/** Honest placeholder for a page that is designed but not built yet. */
export default function PlannedFeature({ stage, summary, items }: PlannedFeatureProps) {
  return (
    <Card>
      <span className="inline-flex rounded-full bg-ink-100 px-2.5 py-1 text-xs font-medium text-ink-700">
        Planned for stage {stage}
      </span>
      <p className="mt-3 text-sm text-ink-700">{summary}</p>
      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <li key={item} className="flex gap-2 rounded-lg bg-ink-50 px-3 py-2 text-sm text-ink-700">
            <span className="text-ink-300" aria-hidden="true">
              ○
            </span>
            {item}
          </li>
        ))}
      </ul>
    </Card>
  );
}

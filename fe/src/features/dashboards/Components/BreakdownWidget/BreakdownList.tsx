import type { Aggregation } from '@/features/dashboards/types';
import { formatMetricValue } from '@/features/dashboards/utils/format-metric';
import type { BreakdownItem } from '@/features/dashboards/services/metrics-api';

export type BreakdownListProps = {
  items: BreakdownItem[];
  agg: Aggregation;
  label: string;
  dimension?: string;
  onSelect?: (key: string) => void;
};

const NOT_FILTERABLE = new Set(['Other', '(none)']);

function Row({ item, agg, dimension, onSelect }: { item: BreakdownItem; agg: Aggregation; dimension?: string; onSelect?: (key: string) => void }) {
  const value = formatMetricValue(item.value, agg);
  const content = (
    <>
      <span className="min-w-0 truncate">{item.key}</span>{' '}
      <span className="shrink-0 font-mono tabular-nums">{value}</span>
    </>
  );
  const classes = 'relative flex w-full items-center justify-between gap-3 px-2.5 py-1.5 text-left text-sm';
  if (!onSelect || NOT_FILTERABLE.has(item.key)) return <div className={classes}>{content}</div>;
  return (
    <button
      type="button"
      onClick={() => onSelect(item.key)}
      className={`${classes} hover:bg-raise/60`}
    >
      {content}
      <span className="sr-only">, filter by {dimension ?? 'this dimension'}</span>
    </button>
  );
}

export function BreakdownList({ items, agg, label, dimension, onSelect }: BreakdownListProps) {
  const largest = items.reduce((max, item) => Math.max(max, item.value), 0);
  return (
    <ul aria-label={label} className="grid gap-1.5">
      {items.map((item) => (
        <li key={item.key} className="relative overflow-hidden rounded-xs">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-series-4/20"
            style={{ width: largest > 0 ? `${(item.value / largest) * 100}%` : '0%' }}
          />
          <Row item={item} agg={agg} dimension={dimension} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  );
}

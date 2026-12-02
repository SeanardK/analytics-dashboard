import type { Aggregation } from '@/features/dashboards/types';
import { formatMetricValue } from '@/features/dashboards/utils/format-metric';
import type { BreakdownItem } from '@/features/dashboards/services/metrics-api';

export type BreakdownListProps = {
  items: BreakdownItem[];
  agg: Aggregation;
  label: string;
};

export function BreakdownList({ items, agg, label }: BreakdownListProps) {
  const largest = items.reduce((max, item) => Math.max(max, item.value), 0);
  return (
    <ul aria-label={label} className="grid gap-1.5">
      {items.map((item) => (
        <li key={item.key} className="relative flex items-center justify-between gap-3 overflow-hidden rounded-xs px-2.5 py-1.5 text-sm">
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-series-4/20"
            style={{ width: largest > 0 ? `${(item.value / largest) * 100}%` : '0%' }}
          />
          <span className="relative min-w-0 truncate">{item.key}</span>
          <span className="relative shrink-0 font-mono tabular-nums">{formatMetricValue(item.value, agg)}</span>
        </li>
      ))}
    </ul>
  );
}

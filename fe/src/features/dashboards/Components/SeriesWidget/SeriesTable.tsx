import type { Aggregation, Interval } from '@/features/dashboards/types';
import { formatMetricValue } from '@/features/dashboards/utils/format-metric';
import { formatBucket } from '@/features/dashboards/utils/format-time';
import type { SeriesPoint } from '@/features/dashboards/utils/series';

export type SeriesTableProps = {
  title: string;
  points: SeriesPoint[];
  interval: Interval;
  agg: Aggregation;
};

export function SeriesTable({ title, points, interval, agg }: SeriesTableProps) {
  return (
    <details className="mt-3 text-sm">
      <summary className="inline-block cursor-pointer rounded-control px-1 py-1 text-muted hover:text-fg">View as table</summary>
      <div role="region" aria-label={`${title} data`} tabIndex={0} className="mt-2 max-h-56 overflow-auto rounded-control border border-line">
        <table className="w-full text-left font-mono text-xs tabular-nums">
          <caption className="sr-only">{title}</caption>
          <thead className="sticky top-0 bg-raise">
            <tr>
              <th scope="col" className="px-3 py-1.5 font-medium text-muted">
                {interval === 'week' ? 'Week' : 'Time'}
              </th>
              <th scope="col" className="px-3 py-1.5 text-right font-medium text-muted">
                {agg === 'sum' ? 'Sum' : 'Count'}
              </th>
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.t} className="border-t border-line">
                <td className="px-3 py-1.5">{formatBucket(point.t, interval)}</td>
                <td className="px-3 py-1.5 text-right">{formatMetricValue(point.value, agg)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

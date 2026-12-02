import { SeriesChart } from '@/features/dashboards/Components/SeriesWidget/SeriesChart';
import { SeriesTable } from '@/features/dashboards/Components/SeriesWidget/SeriesTable';
import type { Aggregation, Interval } from '@/features/dashboards/types';
import { formatMetricValue } from '@/features/dashboards/utils/format-metric';
import { summarizeSeries, type SeriesPoint } from '@/features/dashboards/utils/series';

export type SeriesDisplayProps = {
  title: string;
  points: SeriesPoint[];
  interval: Interval;
  agg: Aggregation;
  color: string;
  chartId: string;
  note?: string;
};

export function SeriesDisplay({ title, points, interval, agg, color, chartId, note }: SeriesDisplayProps) {
  const summary = summarizeSeries(points, interval, (value) => formatMetricValue(value, agg));
  return (
    <figure>
      <figcaption className="sr-only">{`${title}. ${summary}`}</figcaption>
      <SeriesChart points={points} interval={interval} agg={agg} color={color} chartId={chartId} />
      {note && <p className="mt-2 text-xs text-muted">{note}</p>}
      <SeriesTable title={title} points={points} interval={interval} agg={agg} />
    </figure>
  );
}

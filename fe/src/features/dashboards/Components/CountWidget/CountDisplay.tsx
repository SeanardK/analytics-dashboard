import type { Aggregation } from '@/features/dashboards/types';
import { computeDelta, formatMetricValue } from '@/features/dashboards/utils/format-metric';

export type CountDisplayProps = {
  value: number;
  previous: number;
  agg: Aggregation;
  spanDays: number;
};

const TONE = { up: 'text-ok', down: 'text-bad', flat: 'text-muted', none: 'text-muted' } as const;

export function CountDisplay({ value, previous, agg, spanDays }: CountDisplayProps) {
  const delta = computeDelta(value, previous);
  const comparison = `vs previous ${spanDays} ${spanDays === 1 ? 'day' : 'days'}`;
  return (
    <div>
      <p className="font-mono text-4xl font-medium leading-tight tabular-nums">{formatMetricValue(value, agg)}</p>
      <p className={`mt-2 flex flex-wrap items-center gap-x-2 font-mono text-sm tabular-nums ${TONE[delta.kind]}`}>
        {delta.kind === 'up' && (
          <>
            <span aria-hidden="true">&#9650;</span>
            <span className="sr-only">Up</span>
          </>
        )}
        {delta.kind === 'down' && (
          <>
            <span aria-hidden="true">&#9660;</span>
            <span className="sr-only">Down</span>
          </>
        )}
        <span>{delta.label}</span>
        {(delta.kind === 'up' || delta.kind === 'down') && <span className="font-sans text-xs text-muted">{comparison}</span>}
      </p>
    </div>
  );
}

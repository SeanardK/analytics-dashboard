import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCrosshair } from '@/features/dashboards/Components/SeriesWidget/CrosshairContext';
import type { Aggregation, Interval } from '@/features/dashboards/types';
import { formatAxisValue, formatBucket, formatTick } from '@/features/dashboards/utils/format-time';
import { formatMetricValue } from '@/features/dashboards/utils/format-metric';
import { bucketAt, type SeriesPoint } from '@/features/dashboards/utils/series';

export type SeriesChartProps = {
  points: SeriesPoint[];
  interval: Interval;
  agg: Aggregation;
  color: string;
  chartId: string;
};

type TooltipProps = {
  active?: boolean;
  label?: unknown;
  payload?: ReadonlyArray<{ value?: unknown }>;
  interval: Interval;
  agg: Aggregation;
};

function ChartTooltip({ active, label, payload, interval, agg }: TooltipProps) {
  const value = payload?.[0]?.value;
  if (!active || typeof label !== 'string' || typeof value !== 'number') return null;
  return (
    <div className="rounded-control border border-line-strong bg-raise px-2.5 py-1.5 font-mono text-xs tabular-nums">
      <span className="text-muted">{formatBucket(label, interval)}</span>
      <span className="ml-2 font-medium text-fg">{formatMetricValue(value, agg)}</span>
    </div>
  );
}

const TICK = { fill: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' };

export function SeriesChart({ points, interval, agg, color, chartId }: SeriesChartProps) {
  const crosshair = useCrosshair();
  const synced = crosshair.source !== chartId ? bucketAt(points, crosshair.time) : null;
  return (
    <div className="h-56" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={points}
          accessibilityLayer={false}
          margin={{ top: 8, right: 20, bottom: 0, left: 0 }}
          onMouseMove={(state) => {
            if (typeof state.activeLabel === 'string') crosshair.show(chartId, new Date(state.activeLabel).getTime());
          }}
          onMouseLeave={() => crosshair.hide(chartId)}
        >
          <CartesianGrid vertical={false} stroke="var(--line)" />
          <XAxis
            dataKey="t"
            tickFormatter={(value: unknown) => (typeof value === 'string' ? formatTick(value, interval) : '')}
            minTickGap={36}
            tickLine={false}
            axisLine={false}
            tick={TICK}
          />
          <YAxis width={44} allowDecimals={false} tickLine={false} axisLine={false} tick={TICK} tickFormatter={(value: unknown) => (typeof value === 'number' ? formatAxisValue(value) : '')} />
          <Tooltip
            cursor={{ stroke: 'var(--text)', strokeDasharray: '2 3' }}
            content={(props) => <ChartTooltip active={props.active} label={props.label} payload={props.payload} interval={interval} agg={agg} />}
          />
          {synced && <ReferenceLine x={synced} stroke="var(--text)" strokeDasharray="2 3" />}
          <Area
            type="linear"
            dataKey="value"
            stroke={color}
            strokeWidth={2}
            fill={color}
            fillOpacity={0.14}
            dot={false}
            activeDot={{ r: 4, stroke: 'var(--surface)', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

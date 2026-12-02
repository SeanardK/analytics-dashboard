import { Button } from '@/components/Button';
import { StateMessage } from '@/components/StateMessage';
import { SeriesDisplay } from '@/features/dashboards/Components/SeriesWidget/SeriesDisplay';
import { useDashboardQuery } from '@/features/dashboards/hooks/useDashboardQuery';
import { fetchSeries } from '@/features/dashboards/services/metrics-api';
import type { SeriesWidget as SeriesWidgetConfig } from '@/features/dashboards/types';
import { browserTimeZone, spanDays } from '@/features/dashboards/utils/date-range';
import { HOURLY_MAX_DAYS, effectiveInterval, isEmptySeries, seriesColor } from '@/features/dashboards/utils/series';
import { useAsyncData } from '@/hooks/useAsyncData';

export function SeriesWidget({ widget, colorIndex }: { widget: SeriesWidgetConfig; colorIndex: number }) {
  const query = useDashboardQuery();
  const days = spanDays(query.range);
  const wanted = query.interval ?? widget.interval;
  const interval = effectiveInterval(wanted, days);
  const timeZone = browserTimeZone();
  const key = JSON.stringify(['series', query.range, query.filters, widget.type, widget.agg, interval, timeZone]);
  const { state, retry } = useAsyncData(key, (signal) => fetchSeries(query, widget, interval, timeZone, signal));

  if (state.status === 'loading') return <StateMessage compact tone="loading" title="Loading" />;
  if (state.status === 'error') {
    return (
      <StateMessage
        compact
        tone="error"
        title="Could not load this widget"
        description={state.message}
        action={<Button variant="secondary" onClick={retry}>Try again</Button>}
      />
    );
  }
  if (isEmptySeries(state.data.points)) {
    return <StateMessage compact tone="empty" title="No events in this range" description="Try a longer range or remove a filter." />;
  }
  return (
    <SeriesDisplay
      title={widget.title}
      points={state.data.points}
      interval={interval}
      agg={widget.agg}
      color={seriesColor(colorIndex)}
      chartId={widget.id}
      note={interval !== wanted ? `Shown per ${interval} because hourly data is limited to ${HOURLY_MAX_DAYS} days.` : undefined}
    />
  );
}

import { Button } from '@/components/Button';
import { StateMessage } from '@/components/StateMessage';
import { CountDisplay } from '@/features/dashboards/Components/CountWidget/CountDisplay';
import { useDashboardQuery } from '@/features/dashboards/hooks/useDashboardQuery';
import { fetchTotal } from '@/features/dashboards/services/metrics-api';
import type { CountWidget as CountWidgetConfig } from '@/features/dashboards/types';
import { spanDays } from '@/features/dashboards/utils/date-range';
import { useAsyncData } from '@/hooks/useAsyncData';

export function CountWidget({ widget }: { widget: CountWidgetConfig }) {
  const query = useDashboardQuery();
  const key = JSON.stringify(['total', query.range, query.filters, widget.type, widget.agg]);
  const { state, retry } = useAsyncData(key, (signal) => fetchTotal(query, widget, signal));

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
  return <CountDisplay value={state.data.value} previous={state.data.previous} agg={widget.agg} spanDays={spanDays(query.range)} />;
}

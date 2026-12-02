import { Button } from '@/components/Button';
import { StateMessage } from '@/components/StateMessage';
import { BreakdownList } from '@/features/dashboards/Components/BreakdownWidget/BreakdownList';
import { useDashboardQuery } from '@/features/dashboards/hooks/useDashboardQuery';
import { useDashboardQueryActions } from '@/features/dashboards/hooks/useDashboardQueryActions';
import { MAX_FILTERS } from '@/features/dashboards/query-types';
import { fetchBreakdown } from '@/features/dashboards/services/metrics-api';
import type { BreakdownWidget as BreakdownWidgetConfig } from '@/features/dashboards/types';
import { useAsyncData } from '@/hooks/useAsyncData';

export function BreakdownWidget({ widget }: { widget: BreakdownWidgetConfig }) {
  const query = useDashboardQuery();
  const actions = useDashboardQueryActions();
  const canFilter = query.filters.some((filter) => filter.key === widget.dimension) || query.filters.length < MAX_FILTERS;
  const key = JSON.stringify(['breakdown', query.range, query.filters, widget.type, widget.agg, widget.dimension]);
  const { state, retry } = useAsyncData(key, (signal) => fetchBreakdown(query, widget, widget.dimension, signal));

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
  if (state.data.items.every((item) => item.value === 0)) {
    return <StateMessage compact tone="empty" title="No events in this range" description="Try a longer range or remove a filter." />;
  }
  return (
    <BreakdownList
      items={state.data.items}
      agg={widget.agg}
      label={`${widget.title}, by ${widget.dimension}`}
      dimension={widget.dimension}
      onSelect={canFilter ? (value) => actions.addFilter({ key: widget.dimension, value }) : undefined}
    />
  );
}

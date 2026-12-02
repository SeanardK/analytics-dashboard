import { useRef, useState } from 'react';
import { SegmentedControl, type SegmentOption } from '@/components/SegmentedControl';
import { AddFilterDialog } from '@/features/dashboards/Components/AddFilterDialog';
import { DateRangeControl } from '@/features/dashboards/Components/DateRangeControl';
import { FilterChips } from '@/features/dashboards/Components/FilterChips';
import { useDashboardQuery } from '@/features/dashboards/hooks/useDashboardQuery';
import { useDashboardQueryActions } from '@/features/dashboards/hooks/useDashboardQueryActions';
import { MAX_FILTERS } from '@/features/dashboards/query-types';
import { spanDays } from '@/features/dashboards/utils/date-range';
import { HOURLY_MAX_DAYS } from '@/features/dashboards/utils/series';
import type { Interval } from '@/features/dashboards/types';

type IntervalChoice = Interval | 'auto';

export function DashboardControls() {
  const query = useDashboardQuery();
  const actions = useDashboardQueryActions();
  const [adding, setAdding] = useState(false);
  const addRef = useRef<HTMLButtonElement>(null);
  const hourlyAllowed = spanDays(query.range) <= HOURLY_MAX_DAYS;

  const intervalOptions: SegmentOption<IntervalChoice>[] = [
    { value: 'auto', label: 'Auto', hint: 'Each chart uses its saved interval' },
    { value: 'hour', label: 'Hour', disabled: !hourlyAllowed, hint: hourlyAllowed ? undefined : `Hourly data is limited to ${HOURLY_MAX_DAYS} days` },
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ];

  return (
    <section aria-label="Dashboard controls" className="mb-3 flex flex-col rounded-card border border-line bg-surface px-3 sm:mb-4 sm:flex-row sm:flex-wrap sm:items-start sm:px-4">
      <div className="border-b border-line py-0.5 sm:border-b-0 sm:border-r sm:pr-4">
        <DateRangeControl range={query.range} onPreset={actions.setPreset} onCustom={actions.setCustomRange} />
      </div>
      <div className="border-b border-line py-0.5 sm:border-b-0 sm:border-r sm:px-4">
        <SegmentedControl
          label="Interval"
          options={intervalOptions}
          value={query.interval ?? 'auto'}
          onChange={(value) => actions.setInterval(value === 'auto' ? null : value)}
        />
      </div>
      <div className="min-w-0 flex-1 sm:pl-4">
        <FilterChips
          ref={addRef}
          filters={query.filters}
          canAdd={query.filters.length < MAX_FILTERS}
          onAdd={() => setAdding(true)}
          onRemove={(key) => {
            actions.removeFilter(key);
            requestAnimationFrame(() => addRef.current?.focus());
          }}
        />
      </div>
      <AddFilterDialog
        open={adding}
        usedKeys={query.filters.map((filter) => filter.key)}
        onClose={() => setAdding(false)}
        onAdd={(filter) => {
          actions.addFilter(filter);
          setAdding(false);
        }}
      />
    </section>
  );
}

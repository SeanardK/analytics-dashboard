import { forwardRef } from 'react';
import type { DimensionFilter } from '@/features/dashboards/query-types';

export type FilterChipsProps = {
  filters: DimensionFilter[];
  canAdd: boolean;
  onAdd: () => void;
  onRemove: (key: string) => void;
};

export const FilterChips = forwardRef<HTMLButtonElement, FilterChipsProps>(function FilterChips({ filters, canAdd, onAdd, onRemove }, ref) {
  return (
    <div role="group" aria-label="Filters" className="flex min-h-11 flex-wrap items-center gap-2 py-1.5">
      <span aria-hidden="true" className="pr-1 text-xs uppercase tracking-wider text-muted">
        Filters
      </span>
      {filters.map((filter) => (
        <span key={filter.key} className="inline-flex h-8 items-center gap-2 rounded-control border border-line-strong pl-2.5 text-sm">
          <span className="text-muted">{filter.key}</span>
          <span>{filter.value}</span>
          <button
            type="button"
            onClick={() => onRemove(filter.key)}
            aria-label={`Remove filter ${filter.key} ${filter.value}`}
            className="grid size-8 place-items-center rounded-r-control text-muted hover:bg-raise hover:text-fg"
          >
            <span aria-hidden="true">&times;</span>
          </button>
        </span>
      ))}
      <button
        ref={ref}
        type="button"
        onClick={onAdd}
        disabled={!canAdd}
        title={canAdd ? undefined : 'You can use up to 5 filters'}
        className="inline-flex h-8 items-center rounded-control border border-dashed border-line-strong px-2.5 text-sm text-muted hover:text-fg disabled:cursor-not-allowed disabled:opacity-60"
      >
        + Add filter
      </button>
    </div>
  );
});

import { Button } from '@/components/Button';
import { WIDTH_PRESETS } from '@/features/dashboards/utils/layout';

export type WidgetEditActionsProps = {
  widgetId: string;
  title: string;
  index: number;
  total: number;
  width: number;
  onMove: (delta: -1 | 1) => void;
  onResize: (width: number) => void;
  onRemove: () => void;
};

export function WidgetEditActions({ widgetId, title, index, total, width, onMove, onResize, onRemove }: WidgetEditActionsProps) {
  return (
    <>
      <Button id={`move-${widgetId}-earlier`} variant="secondary" size="sm" disabled={index === 0} aria-label={`Move ${title} earlier`} onClick={() => onMove(-1)}>
        Earlier
      </Button>
      <Button id={`move-${widgetId}-later`} variant="secondary" size="sm" disabled={index === total - 1} aria-label={`Move ${title} later`} onClick={() => onMove(1)}>
        Later
      </Button>
      <select
        aria-label={`Width of ${title}`}
        value={width}
        onChange={(event) => onResize(Number(event.target.value))}
        className="h-8 rounded-control border border-line-strong bg-bg px-2 text-sm text-fg"
      >
        {WIDTH_PRESETS.map((preset) => (
          <option key={preset} value={preset}>
            {preset} of 12 columns
          </option>
        ))}
        {!WIDTH_PRESETS.some((preset) => preset === width) && <option value={width}>{width} of 12 columns</option>}
      </select>
      <Button variant="danger" size="sm" className="ml-auto" aria-label={`Remove ${title}`} onClick={onRemove}>
        Remove
      </Button>
    </>
  );
}

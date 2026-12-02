import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { SelectField } from '@/components/SelectField';
import { TextField } from '@/components/TextField';
import { AGGREGATIONS, INTERVALS, WIDGET_KINDS } from '@/features/dashboards/constants';
import type { Aggregation, Interval, Widget, WidgetKind } from '@/features/dashboards/types';
import { DEFAULT_SIZE, WIDTH_PRESETS, newWidgetId } from '@/features/dashboards/utils/layout';

export type AddWidgetFieldsProps = {
  types: string[];
  dimensions: string[];
  onClose: () => void;
  onAdd: (widget: Widget) => void;
};

const KIND_LABELS: Record<WidgetKind, string> = { count: 'Single number', series: 'Trend over time', breakdown: 'Top items by dimension' };
const TITLE_MAX = 80;

type Errors = { title?: string; type?: string; dimension?: string };

export function AddWidgetFields({ types, dimensions, onClose, onAdd }: AddWidgetFieldsProps) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<WidgetKind>('count');
  const [type, setType] = useState('');
  const [agg, setAgg] = useState<Aggregation>('count');
  const [interval, setInterval] = useState<Interval>('day');
  const [dimension, setDimension] = useState('');
  const [width, setWidth] = useState(String(DEFAULT_SIZE.count.w));
  const [errors, setErrors] = useState<Errors>({});

  if (types.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">There are no events yet. Send some events first, then choose what to chart.</p>
        <div className="flex justify-end">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = title.trim();
    const next: Errors = {};
    if (!trimmed) next.title = 'Enter a title.';
    else if (trimmed.length > TITLE_MAX) next.title = `Use at most ${TITLE_MAX} characters.`;
    if (!type) next.type = 'Choose an event type.';
    if (kind === 'breakdown' && !dimension) next.dimension = 'Choose a dimension.';
    setErrors(next);
    if (next.title || next.type || next.dimension) return;
    const base = { id: newWidgetId(), title: trimmed, type, agg, layout: { x: 0, y: 0, w: Number(width), h: DEFAULT_SIZE[kind].h } };
    if (kind === 'series') onAdd({ ...base, kind, interval });
    else if (kind === 'breakdown') onAdd({ ...base, kind, dimension });
    else onAdd({ ...base, kind });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <TextField label="Title" name="title" autoFocus autoComplete="off" value={title} error={errors.title} onChange={(event) => setTitle(event.target.value)} />
      <SelectField
        label="Shows"
        placeholder="Choose a type of widget"
        value={kind}
        options={WIDGET_KINDS.map((item) => ({ value: item, label: KIND_LABELS[item] }))}
        onChange={(event) => {
          const next = WIDGET_KINDS.find((item) => item === event.target.value) ?? 'count';
          setKind(next);
          setWidth(String(DEFAULT_SIZE[next].w));
        }}
      />
      <SelectField
        label="Event type"
        placeholder="Choose an event type"
        value={type}
        error={errors.type}
        options={types.map((item) => ({ value: item, label: item }))}
        onChange={(event) => setType(event.target.value)}
      />
      <SelectField
        label="Measure"
        placeholder="Choose a measure"
        value={agg}
        options={AGGREGATIONS.map((item) => ({ value: item, label: item === 'count' ? 'Count of events' : 'Sum of values' }))}
        onChange={(event) => setAgg(AGGREGATIONS.find((item) => item === event.target.value) ?? 'count')}
      />
      {kind === 'series' && (
        <SelectField
          label="Interval"
          placeholder="Choose an interval"
          value={interval}
          options={INTERVALS.map((item) => ({ value: item, label: item }))}
          onChange={(event) => setInterval(INTERVALS.find((item) => item === event.target.value) ?? 'day')}
        />
      )}
      {kind === 'breakdown' && (
        <SelectField
          label="Dimension"
          placeholder="Choose a dimension"
          value={dimension}
          error={errors.dimension}
          options={dimensions.map((item) => ({ value: item, label: item }))}
          onChange={(event) => setDimension(event.target.value)}
        />
      )}
      <SelectField
        label="Width"
        placeholder="Choose a width"
        value={width}
        options={WIDTH_PRESETS.map((item) => ({ value: String(item), label: `${item} of 12 columns` }))}
        onChange={(event) => setWidth(event.target.value)}
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">Add widget</Button>
      </div>
    </form>
  );
}

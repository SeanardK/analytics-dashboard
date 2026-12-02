import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { SegmentedControl, type SegmentOption } from '@/components/SegmentedControl';
import { TextField } from '@/components/TextField';
import type { DateRange, RangePreset } from '@/features/dashboards/query-types';
import { MAX_RANGE_DAYS } from '@/features/dashboards/query-types';
import { toDateInputValue } from '@/features/dashboards/utils/date-range';

export type DateRangeControlProps = {
  range: DateRange;
  onPreset: (preset: '7d' | '30d' | '90d') => void;
  onCustom: (from: string, to: string) => boolean;
};

const OPTIONS: SegmentOption<RangePreset>[] = [
  { value: '7d', label: '7d' },
  { value: '30d', label: '30d' },
  { value: '90d', label: '90d' },
  { value: 'custom', label: 'Custom' },
];

function CustomRangeForm({ range, onCustom }: Pick<DateRangeControlProps, 'range' | 'onCustom'>) {
  const [from, setFrom] = useState(toDateInputValue(new Date(range.from)));
  const [to, setTo] = useState(toDateInputValue(new Date(new Date(range.to).getTime() - 1)));
  const [error, setError] = useState<string | undefined>();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!from || !to) return setError('Choose both dates.');
    if (from > to) return setError('The start date must not be after the end date.');
    if (!onCustom(from, to)) return setError(`Use a range of at most ${MAX_RANGE_DAYS} days.`);
    setError(undefined);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-wrap items-end gap-3 pb-2">
      <TextField label="From" type="date" name="from" value={from} onChange={(event) => setFrom(event.target.value)} />
      <TextField label="To" type="date" name="to" value={to} onChange={(event) => setTo(event.target.value)} error={error} />
      <Button type="submit" variant="secondary">
        Apply range
      </Button>
    </form>
  );
}

export function DateRangeControl({ range, onPreset, onCustom }: DateRangeControlProps) {
  const [editingCustom, setEditingCustom] = useState(range.preset === 'custom');
  const shown: RangePreset = editingCustom ? 'custom' : range.preset;

  return (
    <div>
      <SegmentedControl
        label="Range"
        options={OPTIONS}
        value={shown}
        onChange={(value) => {
          if (value === 'custom') return setEditingCustom(true);
          setEditingCustom(false);
          onPreset(value);
        }}
      />
      {editingCustom && <CustomRangeForm range={range} onCustom={onCustom} />}
    </div>
  );
}

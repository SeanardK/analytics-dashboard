import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { SelectField } from '@/components/SelectField';
import type { DimensionFilter } from '@/features/dashboards/query-types';

export type AddFilterFieldsProps = {
  dimensions: Record<string, string[]>;
  usedKeys: string[];
  onClose: () => void;
  onAdd: (filter: DimensionFilter) => void;
};

export function AddFilterFields({ dimensions, usedKeys, onClose, onAdd }: AddFilterFieldsProps) {
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');
  const [errors, setErrors] = useState<{ key?: string; value?: string }>({});
  const keys = Object.keys(dimensions).sort();
  const values = key ? (dimensions[key] ?? []) : [];

  if (keys.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted">Your events have no dimensions yet, so there is nothing to filter by.</p>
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
    const next: { key?: string; value?: string } = {};
    if (!key) next.key = 'Choose a dimension.';
    if (key && !value) next.value = 'Choose a value.';
    setErrors(next);
    if (next.key || next.value) return;
    onAdd({ key, value });
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <SelectField
        label="Dimension"
        placeholder="Choose a dimension"
        value={key}
        error={errors.key}
        options={keys.map((item) => ({ value: item, label: usedKeys.includes(item) ? `${item} (replaces current)` : item }))}
        onChange={(event) => {
          setKey(event.target.value);
          setValue('');
        }}
      />
      <SelectField
        label="Value"
        placeholder="Choose a value"
        value={value}
        error={errors.value}
        disabled={!key}
        options={values.map((item) => ({ value: item, label: item }))}
        onChange={(event) => setValue(event.target.value)}
      />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit">Add filter</Button>
      </div>
    </form>
  );
}

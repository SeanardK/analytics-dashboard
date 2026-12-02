import { useId } from 'react';

export type SegmentOption<T extends string> = {
  value: T;
  label: string;
  disabled?: boolean;
  hint?: string;
};

export type SegmentedControlProps<T extends string> = {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
};

export function SegmentedControl<T extends string>({ label, options, value, onChange }: SegmentedControlProps<T>) {
  const name = useId();
  const labelId = `${name}-label`;
  return (
    <div role="radiogroup" aria-labelledby={labelId} className="flex min-h-11 flex-wrap items-stretch">
      <span id={labelId} className="flex w-full items-center pt-1.5 text-xs uppercase sm:w-auto sm:pt-0 sm:pr-2 tracking-wider text-muted">
        {label}
      </span>
      {options.map((option) => (
        <label
          key={option.value}
          title={option.hint}
          className="flex cursor-pointer items-center border-b-2 border-b-transparent px-2.5 text-sm sm:px-3 text-muted hover:text-fg has-checked:border-b-fg has-checked:text-fg has-disabled:cursor-not-allowed has-disabled:opacity-50 has-focus-visible:outline-2 has-focus-visible:outline-brand"
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            disabled={option.disabled}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </div>
  );
}

import type { DateRange, RangePreset } from '@/features/dashboards/query-types';

const DAY_MS = 86_400_000;

const PRESET_DAYS: Record<Exclude<RangePreset, 'custom'>, number> = { '7d': 7, '30d': 30, '90d': 90 };

export function presetRange(preset: Exclude<RangePreset, 'custom'>, now: Date = new Date()): DateRange {
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const from = new Date(to.getFullYear(), to.getMonth(), to.getDate() - PRESET_DAYS[preset]);
  return { preset, from: from.toISOString(), to: to.toISOString() };
}

export function spanDays(range: Pick<DateRange, 'from' | 'to'>): number {
  return Math.max(1, Math.round((new Date(range.to).getTime() - new Date(range.from).getTime()) / DAY_MS));
}

const DATE_INPUT = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDateInput(value: string): Date | null {
  const match = DATE_INPUT.exec(value);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  const valid = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return valid ? date : null;
}

export function customRange(fromInput: string, toInput: string): { value: DateRange; days: number } | null {
  const first = parseDateInput(fromInput);
  const last = parseDateInput(toInput);
  if (!first || !last || first.getTime() > last.getTime()) return null;
  const end = new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1);
  const value: DateRange = { preset: 'custom', from: first.toISOString(), to: end.toISOString() };
  return { value, days: spanDays(value) };
}

export function toDateInputValue(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

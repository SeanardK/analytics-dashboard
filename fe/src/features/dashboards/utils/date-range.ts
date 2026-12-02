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

export function browserTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

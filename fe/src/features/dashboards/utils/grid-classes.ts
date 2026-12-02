const SPAN: Record<number, string> = {
  1: 'md:col-span-1',
  2: 'md:col-span-2',
  3: 'md:col-span-3',
  4: 'md:col-span-4',
  5: 'md:col-span-5',
  6: 'md:col-span-6',
  7: 'md:col-span-7',
  8: 'md:col-span-8',
  9: 'md:col-span-9',
  10: 'md:col-span-10',
  11: 'md:col-span-11',
  12: 'md:col-span-12',
};

const HEIGHT: Record<number, string> = {
  1: 'md:min-h-16',
  2: 'md:min-h-32',
  3: 'md:min-h-48',
  4: 'md:min-h-64',
  5: 'md:min-h-80',
  6: 'md:min-h-96',
  7: 'md:min-h-112',
  8: 'md:min-h-128',
  9: 'md:min-h-144',
  10: 'md:min-h-160',
  11: 'md:min-h-176',
  12: 'md:min-h-192',
};

function clamp(value: number): number {
  return Math.min(12, Math.max(1, Math.round(value)));
}

export function widgetSizeClasses(layout: { w: number; h: number }): string {
  return `${SPAN[clamp(layout.w)]} ${HEIGHT[clamp(layout.h)]}`;
}

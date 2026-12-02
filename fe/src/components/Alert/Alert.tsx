import type { ReactNode } from 'react';

type Tone = 'error' | 'info';

const TONES: Record<Tone, string> = {
  error: 'border-bad text-bad',
  info: 'border-line-strong text-fg',
};

export function Alert({ tone = 'error', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-control border bg-raise px-3 py-2 text-sm ${TONES[tone]}`}>
      {children}
    </div>
  );
}

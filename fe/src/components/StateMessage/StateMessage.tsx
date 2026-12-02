import type { ReactNode } from 'react';
import { Spinner } from '@/components/Spinner';

type Tone = 'loading' | 'empty' | 'error';

export type StateMessageProps = {
  tone: Tone;
  title: string;
  description?: string;
  action?: ReactNode;
  compact?: boolean;
};

export function StateMessage({ tone, title, description, action, compact = false }: StateMessageProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : tone === 'loading' ? 'status' : undefined}
      className={`flex flex-col items-center justify-center gap-2 px-4 text-center ${compact ? 'py-2' : 'py-8'}`}
    >
      <p className={`flex items-center gap-2 font-medium ${tone === 'error' ? 'text-bad' : 'text-fg'}`}>
        {tone === 'loading' && <Spinner />}
        {title}
      </p>
      {description && <p className="max-w-prose text-sm text-muted">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

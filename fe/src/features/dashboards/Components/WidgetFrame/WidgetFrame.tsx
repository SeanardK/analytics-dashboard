import { useId, type ReactNode } from 'react';

export type WidgetFrameProps = {
  title: string;
  tag: string;
  className?: string;
  actions?: ReactNode;
  children: ReactNode;
};

export function WidgetFrame({ title, tag, className = '', actions, children }: WidgetFrameProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={`flex min-w-0 flex-col rounded-card border border-line bg-surface ${className}`}>
      <div className="flex items-baseline justify-between gap-2 border-b border-line px-4 py-3">
        <h2 id={titleId} className="min-w-0 truncate text-sm font-medium text-muted">
          {title}
        </h2>
        <span className="shrink-0 text-xs uppercase tracking-wider text-muted">{tag}</span>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2">{actions}</div>}
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}

import type { ComponentProps } from 'react';
import { Spinner } from '@/components/Spinner';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const SIZES = { md: 'h-10 px-4', sm: 'h-8 px-2.5' } as const;

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-on-brand hover:bg-brand-hover',
  secondary: 'border border-line-strong text-fg hover:bg-raise',
  ghost: 'text-muted hover:bg-raise hover:text-fg',
  danger: 'text-bad hover:bg-raise',
};

export type ButtonProps = ComponentProps<'button'> & {
  variant?: Variant;
  size?: keyof typeof SIZES;
  loading?: boolean;
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-control text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${SIZES[size]} ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

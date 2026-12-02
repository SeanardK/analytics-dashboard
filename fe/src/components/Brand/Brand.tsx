export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2 font-semibold tracking-wide">
      <span className="size-2.5 rounded-xs bg-brand" aria-hidden="true" />
      <span className={compact ? 'sr-only sm:not-sr-only' : undefined}>Tallyboard</span>
    </span>
  );
}

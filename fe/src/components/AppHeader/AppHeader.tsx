import type { ReactNode } from 'react';
import { Brand } from '@/components/Brand';
import { Button } from '@/components/Button';

export type AppHeaderProps = {
  email: string;
  onSignOut: () => void;
  signingOut?: boolean;
  nav?: ReactNode;
};

export function AppHeader({ email, onSignOut, signingOut = false, nav }: AppHeaderProps) {
  return (
    <header className="flex h-13 items-stretch border-b border-line px-3 sm:px-5">
      <div className="flex items-center border-r border-line pr-4 sm:pr-5">
        <Brand compact />
      </div>
      <div className="flex min-w-0 flex-1 items-stretch">{nav}</div>
      <div className="flex items-center gap-3 pl-3">
        <span className="hidden max-w-56 truncate text-sm text-muted sm:block">{email}</span>
        <Button variant="ghost" onClick={onSignOut} loading={signingOut} className="h-8 px-3">
          Sign out
        </Button>
      </div>
    </header>
  );
}

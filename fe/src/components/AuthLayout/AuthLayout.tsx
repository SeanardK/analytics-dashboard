import type { ReactNode } from 'react';
import { Brand } from '@/components/Brand';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex h-13 items-center border-b border-line px-5">
        <Brand />
      </header>
      <main id="main" className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-4 py-10">
        {children}
      </main>
    </div>
  );
}

import { useEffect, useState } from 'react';

export type AsyncState<T> =
  | { status: 'loading' }
  | { status: 'ready'; data: T }
  | { status: 'error'; message: string };

type Settled<T> = { key: string; attempt: number; state: AsyncState<T> };

export function useAsyncData<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal)
      .then((data) => setSettled({ key, attempt, state: { status: 'ready', data } }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const message = error instanceof Error ? error.message : 'Something went wrong. Try again.';
        setSettled({ key, attempt, state: { status: 'error', message } });
      });
    return () => controller.abort();
  }, [key, attempt]);

  const state: AsyncState<T> =
    settled && settled.key === key && settled.attempt === attempt ? settled.state : { status: 'loading' };

  return { state, retry: () => setAttempt((value) => value + 1) };
}

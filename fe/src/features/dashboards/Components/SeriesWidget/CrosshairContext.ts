import { createContext, useContext } from 'react';

export type CrosshairState = { time: number | null; source: string | null };

export type CrosshairContextValue = CrosshairState & {
  show: (source: string, time: number) => void;
  hide: (source: string) => void;
};

export const CrosshairContext = createContext<CrosshairContextValue>({
  time: null,
  source: null,
  show: () => undefined,
  hide: () => undefined,
});

export function useCrosshair(): CrosshairContextValue {
  return useContext(CrosshairContext);
}

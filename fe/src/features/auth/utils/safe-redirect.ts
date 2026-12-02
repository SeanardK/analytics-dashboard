import { ROUTES } from '@/constants/routes';
import { isRecord } from '@/utils/guards';

export function redirectTarget(state: unknown): string {
  if (!isRecord(state)) return ROUTES.home;
  const from = state.from;
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) return ROUTES.home;
  if (from === ROUTES.login || from === ROUTES.register) return ROUTES.home;
  return from;
}

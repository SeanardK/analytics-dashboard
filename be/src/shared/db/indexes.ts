import type { Db } from 'mongodb';
import { ensureRefreshIndexes } from '../../features/auth/refreshTokens.js';
import { ensureUserIndexes } from '../../features/auth/userRepository.js';

export async function ensureIndexes(db: Db): Promise<void> {
  await ensureUserIndexes(db);
  await ensureRefreshIndexes(db);
}

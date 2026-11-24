import type { Db } from 'mongodb';
import { ensureUserIndexes } from '../../features/auth/userRepository.js';

export async function ensureIndexes(db: Db): Promise<void> {
  await ensureUserIndexes(db);
}

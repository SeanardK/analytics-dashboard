import { z } from 'zod';
import { seedDemo } from './features/events/seed.js';
import { ensureIndexes } from './shared/db/indexes.js';
import { closeDb, connectDb } from './shared/db/mongo.js';

const schema = z.object({
  RUN_SEED: z.literal('true', { error: 'Set RUN_SEED=true to load demo data' }),
  SEED_EMAIL: z.email().default('demo@example.test'),
  SEED_PASSWORD: z.string().min(10, { error: 'SEED_PASSWORD is required, at least 10 characters' }).max(72),
});

async function main(): Promise<void> {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`).join('\n');
    throw new Error(message);
  }
  const db = await connectDb();
  await ensureIndexes(db);
  const result = await seedDemo(db, {
    email: parsed.data.SEED_EMAIL,
    password: parsed.data.SEED_PASSWORD,
  });
  console.log(`demo data loaded: ${result.events} events for ${parsed.data.SEED_EMAIL}`);
}

main()
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'seed failed');
    process.exitCode = 1;
  })
  .finally(closeDb);

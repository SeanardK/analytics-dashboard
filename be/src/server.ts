import { createApp } from './app.js';
import { env } from './shared/config/env.js';
import { closeDb, connectDb } from './shared/db/mongo.js';

async function main(): Promise<void> {
  const db = await connectDb();
  const app = createApp(db);
  const server = app.listen(env().PORT, () => {
    console.log(`api listening on ${env().PORT}`);
  });

  const stop = async (): Promise<void> => {
    server.close();
    await closeDb();
    process.exit(0);
  };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'startup failed');
  process.exit(1);
});

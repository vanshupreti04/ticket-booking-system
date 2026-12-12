import { createApp } from './app';
import { config } from './config';
import { PgDatabase } from './db/database';
import { migrate } from './db/migrate';

async function main() {
  const db = new PgDatabase();
  await migrate(db);
  const server = createApp(db).listen(config.port, () => {
    console.log(`API listening on http://localhost:${config.port}`);
  });

  const shutdown = () => server.close(() => db.close().then(() => process.exit(0)));
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

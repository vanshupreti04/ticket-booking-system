import { PgDatabase } from '../../src/db/database';
import { migrate } from '../../src/db/migrate';
import 'dotenv/config';

/** Creates the schema once in the test database before any test file runs. */
export default async function globalSetup() {
  const url = process.env.TEST_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/ticketing_test';
  const db = new PgDatabase(url);
  try {
    await migrate(db);
  } finally {
    await db.close();
  }
}

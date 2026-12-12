import fs from 'fs';
import path from 'path';
import { Queryable, PgDatabase } from './database';

/** Applies the (idempotent) schema to the given database. */
export async function migrate(db: Queryable): Promise<void> {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await db.query(sql);
}

// Allow `npm run migrate`
if (require.main === module) {
  const db = new PgDatabase();
  migrate(db)
    .then(() => console.log('Database schema is up to date.'))
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => db.close());
}

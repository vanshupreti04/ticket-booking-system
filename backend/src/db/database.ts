import { Pool, QueryResult, QueryResultRow } from 'pg';
import { config } from '../config';

/** Anything that can run a SQL query: the pool itself or a transaction client. */
export interface Queryable {
  query<R extends QueryResultRow = any>(text: string, params?: unknown[]): Promise<QueryResult<R>>;
}

/**
 * Abstraction over the database used by services (Dependency Inversion).
 * `transaction` runs the callback inside BEGIN/COMMIT and rolls back on any error.
 */
export interface Database extends Queryable {
  transaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export class PgDatabase implements Database {
  private readonly pool: Pool;

  constructor(connectionString: string = config.databaseUrl) {
    this.pool = new Pool({ connectionString, max: 10 });
  }

  query<R extends QueryResultRow = any>(text: string, params?: unknown[]) {
    return this.pool.query<R>(text, params);
  }

  async transaction<T>(work: (tx: Queryable) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      const result = await work(client);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  close() {
    return this.pool.end();
  }
}

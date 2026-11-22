/**
 * In-memory SQLite behind the bits of the D1 API our raw queries use
 * Lets SQL and migrations be tested for real, rather than against mocks
 */

import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { D1Database } from '@cloudflare/workers-types';

const MIGRATIONS_DIR = path.resolve(import.meta.dirname, '../../../../database/migrations');

// Every migration in order, so tests run against the real schema
const ALL_MIGRATIONS = readdirSync(MIGRATIONS_DIR)
  .filter((name) => name.endsWith('.sql'))
  .sort();

class SqliteStatement {
  private params: SQLInputValue[] = [];

  constructor(
    private readonly db: DatabaseSync,
    readonly sql: string
  ) {}

  bind(...params: SQLInputValue[]): this {
    this.params = params;
    return this;
  }

  all<T>(): Promise<{ results: T[]; success: true; meta: object }> {
    const results = this.db.prepare(this.sql).all(...this.params) as T[];
    return Promise.resolve({ results, success: true, meta: {} });
  }

  first<T>(): Promise<T | null> {
    const row = this.db.prepare(this.sql).get(...this.params) as T | undefined;
    return Promise.resolve(row ?? null);
  }

  run(): Promise<{ success: true; meta: { changes: number } }> {
    return Promise.resolve(this.runSync());
  }

  runSync(): { success: true; meta: { changes: number } } {
    const { changes } = this.db.prepare(this.sql).run(...this.params);
    return { success: true, meta: { changes: Number(changes) } };
  }
}

/* Fresh in-memory database with the full schema, batches run as one transaction like D1 */
export function createSqliteD1() {
  const db = new DatabaseSync(':memory:');
  for (const name of ALL_MIGRATIONS) {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Only our own migrations
    db.exec(readFileSync(path.join(MIGRATIONS_DIR, name), 'utf8'));
  }

  const d1 = {
    prepare: (sql: string) => new SqliteStatement(db, sql),
    batch: (statements: SqliteStatement[]) => {
      db.exec('BEGIN');
      try {
        const results = statements.map((statement) => statement.runSync());
        db.exec('COMMIT');
        return Promise.resolve(results);
      } catch (error) {
        db.exec('ROLLBACK');
        return Promise.reject(error);
      }
    },
  };

  return { db, d1: d1 as unknown as D1Database };
}

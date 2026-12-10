import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { D1Database } from '@cloudflare/workers-types';
import type { AppBindings } from '../env';

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = resolve(__dirname, '../../migrations');

function normalizeBindings(params: unknown[]): SQLInputValue[] {
  return params.map((p): SQLInputValue => {
    if (p === undefined || p === null) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    if (typeof p === 'string' || typeof p === 'number' || typeof p === 'bigint') return p;
    if (p instanceof Uint8Array) return p;
    return String(p);
  });
}

class SqliteD1PreparedStatement {
  private boundParams: SQLInputValue[] = [];

  constructor(
    private readonly sqlite: DatabaseSync,
    private readonly sql: string,
  ) {}

  bind(...values: unknown[]) {
    this.boundParams = normalizeBindings(values);
    return this;
  }

  private buildMeta(changes = 0, lastRowId = 0) {
    return {
      duration: 0,
      size_after: 0,
      rows_read: 0,
      rows_written: changes,
      last_row_id: lastRowId,
      changed_db: changes > 0,
      changes,
    };
  }

  async first<T = Record<string, unknown>>(colName?: string): Promise<T | null> {
    const stmt = this.sqlite.prepare(this.sql);
    const row = stmt.get(...this.boundParams);
    if (!row) return null;
    if (colName !== undefined) {
      return (row[colName] as T) ?? null;
    }
    return row as T;
  }

  async run() {
    const stmt = this.sqlite.prepare(this.sql);
    const res = stmt.run(...this.boundParams);
    const changes = Number(res.changes ?? 0);
    const lastRowId = Number(res.lastInsertRowid ?? 0);
    return {
      results: [],
      success: true,
      meta: this.buildMeta(changes, lastRowId),
    };
  }

  async all<T = Record<string, unknown>>() {
    const stmt = this.sqlite.prepare(this.sql);
    const trimmed = this.sql.trim().toUpperCase();
    if (
      trimmed.startsWith('SELECT') ||
      trimmed.startsWith('WITH') ||
      trimmed.startsWith('PRAGMA') ||
      trimmed.includes('RETURNING')
    ) {
      const results = stmt.all(...this.boundParams) as T[];
      return {
        results,
        success: true,
        meta: this.buildMeta(0, 0),
      };
    }
    const res = stmt.run(...this.boundParams);
    return {
      results: [] as T[],
      success: true,
      meta: this.buildMeta(Number(res.changes ?? 0), Number(res.lastInsertRowid ?? 0)),
    };
  }

  async raw<T = unknown[]>(options?: { columnNames?: boolean }): Promise<T[]> {
    const stmt = this.sqlite.prepare(this.sql);
    const rows = stmt.all(...this.boundParams);
    if (rows.length === 0) return [];
    const cols = Object.keys(rows[0]!);
    const values = rows.map((row) => cols.map((col) => row[col])) as T[];
    if (options?.columnNames) {
      return [cols as unknown as T, ...values];
    }
    return values;
  }
}

export interface TestDbContext {
  sqlite: DatabaseSync;
  d1: D1Database;
  env: AppBindings;
  close: () => void;
}

/**
 * Creates a fresh in-memory SQLite database wrapped in a Cloudflare D1-compatible adapter
 * and executes all generated Drizzle SQL migrations from `apps/api/migrations/`.
 */
export function createTestD1(overrides?: Partial<AppBindings>): TestDbContext {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec('PRAGMA foreign_keys = ON;');

  const migrationFiles = readdirSync(MIGRATIONS_DIR)
    .filter((file) => file.endsWith('.sql'))
    .sort();

  for (const file of migrationFiles) {
    const sql = readFileSync(resolve(MIGRATIONS_DIR, file), 'utf8');
    const statements = sql
      .split('--> statement-breakpoint')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const statement of statements) {
      sqlite.exec(statement);
    }
  }

  const d1 = {
    prepare(query: string) {
      return new SqliteD1PreparedStatement(sqlite, query);
    },
    async batch(statements: SqliteD1PreparedStatement[]) {
      const results = [];
      sqlite.exec('BEGIN');
      try {
        for (const stmt of statements) {
          results.push(await stmt.all());
        }
        sqlite.exec('COMMIT');
      } catch (err) {
        sqlite.exec('ROLLBACK');
        throw err;
      }
      return results;
    },
    async exec(query: string) {
      sqlite.exec(query);
      return { count: 1, duration: 0 };
    },
    async dump() {
      return new ArrayBuffer(0);
    },
  } as unknown as D1Database;

  const env: AppBindings = {
    DB: d1,
    APP_ENV: 'test',
    DEFAULT_TIMEZONE: 'Asia/Kuala_Lumpur',
    SESSION_SECRET: 'test-session-secret-0123456789abcdef',
    CF_ACCESS_ENABLED: 'false',
    ...overrides,
  };

  return {
    sqlite,
    d1,
    env,
    close: () => sqlite.close(),
  };
}

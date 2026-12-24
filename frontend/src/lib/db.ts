import { Pool, type PoolClient, type QueryResultRow } from "pg";

export type SqlValue = string | number | null | Uint8Array | Buffer;

export interface Statement {
  bind(...values: SqlValue[]): Statement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ meta: { last_row_id: number; changes: number } }>;
}

export interface Database {
  prepare(query: string): Statement;
  batch<T = unknown>(statements: Statement[]): Promise<T[]>;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS dashboard (
  id SERIAL PRIMARY KEY,
  total_balance DOUBLE PRECISION NOT NULL DEFAULT 0,
  total_income DOUBLE PRECISION NOT NULL DEFAULT 0,
  total_expense DOUBLE PRECISION NOT NULL DEFAULT 0,
  last_flow_date TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS fund_flow (
  id SERIAL PRIMARY KEY,
  transaction_date TEXT NOT NULL,
  item TEXT NOT NULL,
  amount DOUBLE PRECISION NOT NULL,
  remark TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS files (
  id SERIAL PRIMARY KEY,
  ext TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS file_chunks (
  id SERIAL PRIMARY KEY,
  file_id INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE,
  seq INTEGER NOT NULL,
  data BYTEA NOT NULL
);

CREATE TABLE IF NOT EXISTS exhibition (
  id SERIAL PRIMARY KEY,
  region TEXT NOT NULL,
  name TEXT NOT NULL,
  start_date TEXT,
  end_date TEXT,
  location TEXT NOT NULL DEFAULT '',
  type TEXT NOT NULL DEFAULT '',
  booth_fee TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  remark TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '待商榷',
  created_at TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  link TEXT NOT NULL DEFAULT '',
  cover_image_id INTEGER REFERENCES files(id)
);

CREATE TABLE IF NOT EXISTS exhibition_attachments (
  id SERIAL PRIMARY KEY,
  exhibition_id INTEGER NOT NULL REFERENCES exhibition(id) ON DELETE CASCADE,
  file_id INTEGER NOT NULL REFERENCES files(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS service (
  id SERIAL PRIMARY KEY,
  address TEXT NOT NULL,
  protocol TEXT NOT NULL DEFAULT 'tcp',
  note TEXT NOT NULL DEFAULT '',
  last_status TEXT NOT NULL DEFAULT 'unknown',
  last_checked_at TEXT,
  updated_at TEXT NOT NULL
);
`;

let pool: Pool | null = null;
let schemaReady: Promise<void> | null = null;

function getPool(): Pool {
  if (!pool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is not set");
    }
    pool = new Pool({ connectionString });
  }
  return pool;
}

function toParams(sql: string): string {
  let index = 0;
  return sql.replace(/\?/g, () => `$${++index}`);
}

class PgStatement implements Statement {
  constructor(
    private readonly client: Pool | PoolClient,
    private readonly sql: string,
    private readonly values: SqlValue[] = [],
  ) {}

  bind(...values: SqlValue[]): Statement {
    return new PgStatement(this.client, this.sql, values);
  }

  async all<T = Record<string, unknown>>(): Promise<{ results: T[] }> {
    const result = await this.client.query<QueryResultRow>(toParams(this.sql), this.values);
    return { results: result.rows as T[] };
  }

  async first<T = Record<string, unknown>>(): Promise<T | null> {
    const { results } = await this.all<T>();
    return results[0] ?? null;
  }

  async run(): Promise<{ meta: { last_row_id: number; changes: number } }> {
    const trimmed = this.sql.trim().replace(/;+\s*$/, "");
    const isInsert = /^\s*INSERT\s+/i.test(trimmed);
    const hasReturning = /\bRETURNING\b/i.test(trimmed);
    const sql = isInsert && !hasReturning ? `${trimmed} RETURNING id` : trimmed;
    const result = await this.client.query<QueryResultRow>(toParams(sql), this.values);
    const row = result.rows[0] as { id?: number } | undefined;
    return {
      meta: {
        last_row_id: row?.id != null ? Number(row.id) : 0,
        changes: result.rowCount ?? 0,
      },
    };
  }
}

class PgDatabase implements Database {
  constructor(private readonly client: Pool | PoolClient) {}

  prepare(query: string): Statement {
    return new PgStatement(this.client, query);
  }

  async batch<T = unknown>(statements: Statement[]): Promise<T[]> {
    const out: T[] = [];
    for (const statement of statements) {
      out.push((await statement.run()) as T);
    }
    return out;
  }
}

export async function ensureSchema(): Promise<void> {
  if (!schemaReady) {
    schemaReady = (async () => {
      const client = getPool();
      await client.query(SCHEMA_SQL);
    })().catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  await schemaReady;
}

export async function withDb<T>(fn: (db: Database) => Promise<T>): Promise<T> {
  await ensureSchema();
  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    const db = new PgDatabase(client);
    const result = await fn(db);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
      /* ignore */
    }
    throw err;
  } finally {
    client.release();
  }
}

export function getDb(): Database {
  return new PgDatabase(getPool());
}

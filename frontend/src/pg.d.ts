declare module "pg" {
  import type { EventEmitter } from "events";

  export type QueryResultRow = Record<string, unknown>;

  export interface QueryResult<T = QueryResultRow> {
    rows: T[];
    rowCount: number | null;
  }

  export interface PoolClient {
    query<T extends QueryResultRow = QueryResultRow>(
      text: string,
      values?: unknown[],
    ): Promise<QueryResult<T>>;
    release(): void;
  }

  export class Pool extends EventEmitter {
    constructor(config?: { connectionString?: string });
    connect(): Promise<PoolClient>;
    query<T extends QueryResultRow = QueryResultRow>(
      text: string,
      values?: unknown[],
    ): Promise<QueryResult<T>>;
    end(): Promise<void>;
  }
}

// The module's table, as Kysely types (ADR-0056 §2), and the shape of its migrations. Text columns only, no foreign
// keys: a row is a kind, its parameters and when it was left.
import type { Expression, Kysely } from "kysely";

export interface NoticesTables {
  // id: the host's id (NoticeSetup.newId). params: the kind's parameters as JSON. created_at: ISO text.
  permission_notice: {
    id: string;
    kind: string;
    params: string;
    created_at: string;
  };
}

// A migration of the module: the host's migrator passes how its engine ends a CREATE TABLE (SQLite: STRICT;
// PostgreSQL: nothing), so the module writes no engine-specific SQL.
export interface NoticesMigration {
  up: (db: Kysely<unknown>, tableEnd: Expression<unknown>) => Promise<void>;
}

// The module's table, as Kysely types (ADR-0054 §2), and the shape of its migrations. user_id is the host's user id,
// without a foreign key: the users table belongs to each application, and a row is gone after keptMs anyway.
import type { Expression, Kysely } from "kysely";

export interface IdempotencyTables {
  // request: «METHOD /path?query» the key answered, then its body's size and SHA-256 (S6 SRV-5). status and body: null while the first try runs. created_at: ISO text.
  idempotency: {
    user_id: string;
    key: string;
    request: string | null;
    status: number | null;
    body: string | null;
    created_at: string;
  };
}

// A migration of the module: the host's migrator passes how its engine ends a CREATE TABLE (SQLite: STRICT;
// PostgreSQL: nothing), so the module writes no engine-specific SQL.
export interface RequestGuardMigration {
  up: (db: Kysely<unknown>, tableEnd: Expression<unknown>) => Promise<void>;
}

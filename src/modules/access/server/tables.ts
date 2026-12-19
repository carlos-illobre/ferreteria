// The module's tables, as Kysely types (ADR-0047 §2), and the shape of its migrations. user_id is the host's
// user id, without a foreign key: the users table belongs to each application.
import type { Expression, Kysely } from "kysely";

export interface AccessTables {
  // id: a UUID made by the host, or a fixed role's key. name_key: the name folded (lowercase, no accents),
  // unique, so a name never repeats whatever its case (RF-US-16).
  role: {
    id: string;
    name: string;
    name_key: string;
    description: string;
    version: number;
    created_at: string;
  };
  role_permission: {
    role_id: string;
    permission: string;
  };
  user_role: {
    user_id: string;
    role_id: string;
  };
}

// A migration of the module: the host's migrator passes how its engine ends a CREATE TABLE (SQLite: STRICT;
// PostgreSQL: nothing), so the module writes no engine-specific SQL.
export interface AccessMigration {
  up: (db: Kysely<unknown>, tableEnd: Expression<unknown>) => Promise<void>;
}

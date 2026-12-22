// The module's table, as Kysely types (ADR-0052 §3, §7), and the shape of its migrations. user_id and reviewed_by
// are the host's user ids, without a foreign key: the users table belongs to each application.
import type { Expression, Kysely } from "kysely";

export interface AnomalyTables {
  anomaly: {
    id: string;
    type: string;
    // Unique: "<kind>:<key>" for a once kind, "<kind>:<key>:<id>" for each episode of a count kind.
    key: string;
    // "<kind>:<key>" while a count episode is open, so a new time adds to it; null otherwise.
    open_key: string | null;
    // The product, file or amount it is about.
    subject: string;
    // What it shows to decide, as JSON.
    data: string | null;
    origin_id: string | null;
    // null when no one did it (a daily task).
    user_id: string | null;
    created_at: string;
    day: string;
    // The last time it happened; null in rows stored before the module counted (same as created_at).
    last_at: string | null;
    // null in rows stored before the module counted (once).
    occurrences: number | null;
    closed_at: string | null;
    reviewed_at: string | null;
    reviewed_by: string | null;
    review_comment: string | null;
  };
}

// A migration of the module: the host's migrator passes how its engine ends a CREATE TABLE (SQLite: STRICT;
// PostgreSQL: nothing), so the module writes no engine-specific SQL.
export interface AnomalyMigration {
  up: (db: Kysely<unknown>, tableEnd: Expression<unknown>) => Promise<void>;
}

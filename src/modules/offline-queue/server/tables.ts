// The module's tables, as Kysely types (ADR-0060 §3, §5), and the shape of its migrations. user_id is the host's user id,
// without a foreign key: the users table belongs to each application. Every instant is ISO text.
import type { Expression, Kysely } from "kysely";

export interface OfflineQueueTables {
  // One per sign-in (sign_in: what names it for the host). last_done_at: the time of the last operation recorded with it.
  // closed_at: its device has nothing left of it; what still arrives goes to review.
  offline_key: {
    id: string;
    user_id: string;
    sign_in: string;
    secret: string;
    created_at: string;
    last_done_at: string | null;
    closed_at: string | null;
  };
  // What arrived in each place of a key, so the same one twice is answered and not done again. print: the SHA-256 of what
  // arrived. operation_id: null when it could not be told.
  offline_entry: {
    key_id: string;
    position: number;
    operation_id: string | null;
    print: string;
    result: "recorded" | "review";
    // JSON.
    answer: string;
    arrived_at: string;
  };
  // What someone has to decide: the operation as it arrived (JSON).
  offline_review: {
    id: string;
    user_id: string;
    operation: string;
    done_at: string;
    is_exact: 0 | 1;
    // JSON: a list of codes.
    reasons: string;
    arrived_at: string;
    decided_at: string | null;
    decision: "recorded" | "discarded" | null;
  };
}

// A migration of the module: the host's migrator passes how its engine ends a CREATE TABLE (SQLite: STRICT;
// PostgreSQL: nothing), so the module writes no engine-specific SQL.
export interface OfflineQueueMigration {
  up: (db: Kysely<unknown>, tableEnd: Expression<unknown>) => Promise<void>;
}

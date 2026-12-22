// The module's tables, as Kysely types (ADR-0050 §4), and the shape of its migrations. Text and integer columns
// only (RF-AU-22); JSON is stored as text. user_id is the host's user id, without a foreign key.
import type { Expression, Kysely } from "kysely";

export interface AuditTables {
  // One per action of a person. seq orders the chain; hash = sha256(prev_hash + the entry, its changes and targets).
  audit_entry: {
    id: string;
    seq: number;
    at: string;
    user_id: string;
    session_ref: string | null;
    device: string | null;
    ip: string | null;
    route: string;
    type: string;
    type_group: string;
    device_at: string | null;
    reasons: string;
    outcome: string;
    outcome_code: string | null;
    summary: string | null;
    prev_hash: string;
    hash: string;
  };
  // What the person changed by hand, one row per changed row of an edited table, in the order it happened.
  // kind: insert, update, delete, or unknown (a write the module could not read: «cambio sin detalle»).
  audit_change: {
    entry_id: string;
    position: number;
    table_name: string;
    record_key: string;
    kind: string;
    fields: string;
  };
  // Whom or what the action touched; name_then is null for someone outside (ADR-0050 §8).
  audit_target: {
    entry_id: string;
    kind: string;
    target_id: string;
    name_then: string | null;
  };
  // One row: the chain's last seq and hash, and where the expired entries were cut (ADR-0050 §6, §7).
  audit_head: {
    seq: number;
    hash: string;
    pruned_seq: number;
    pruned_hash: string;
  };
}

// A migration of the module: the host's migrator passes how its engine ends a CREATE TABLE (SQLite: STRICT;
// PostgreSQL: nothing), so the module writes no engine-specific SQL.
export interface AuditMigration {
  up: (db: Kysely<unknown>, tableEnd: Expression<unknown>) => Promise<void>;
}

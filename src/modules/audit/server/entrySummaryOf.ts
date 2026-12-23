// An entry row as the list shows it (ADR-0050 §9): its summary's counts and its targets, read back from their rows.
import type { Kysely } from "kysely";
import type { AuditEntrySummary, AuditOutcome, AuditTarget } from "../shared/types";
import type { AuditTables } from "./tables";

type EntryRow = AuditTables["audit_entry"];

type TargetRow = AuditTables["audit_target"];

// The targets of some entries, ordered by kind and id.
export const readTargets = async (db: Kysely<AuditTables>, ids: readonly string[]): Promise<TargetRow[]> =>
  ids.length === 0
    ? []
    : db
        .selectFrom("audit_target")
        .selectAll()
        .where("entry_id", "in", ids)
        .orderBy("kind")
        .orderBy("target_id")
        .execute();

// rows: the targets of this entry and maybe others'.
export const entrySummaryOf = (row: EntryRow, rows: readonly TargetRow[]): AuditEntrySummary => {
  const { counts = {} } = (row.summary === null ? {} : JSON.parse(row.summary)) as Partial<
    Pick<AuditEntrySummary, "counts">
  >;
  return {
    id: row.id,
    seq: row.seq,
    at: row.at,
    userId: row.user_id,
    type: row.type,
    outcome: row.outcome as AuditOutcome,
    outcomeCode: row.outcome_code,
    counts,
    targets: rows
      .filter(({ entry_id }) => entry_id === row.id)
      .map(({ kind, target_id, name_then }): AuditTarget => ({ kind, id: target_id, name: name_then })),
  };
};

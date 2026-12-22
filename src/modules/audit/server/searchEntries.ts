// The «Actividad» list (ADR-0050 §9, RF-AU-19): the entries a filter asks for, newest first by seq, a page at a
// time (50 unless said), with the seq to ask the next page before (null on the last one).
import type { Kysely } from "kysely";
import type { AuditEntrySummary, AuditFilter } from "../shared/types";
import { entrySummaryOf, readTargets } from "./entrySummaryOf";
import type { AuditTables } from "./tables";

export const auditPageDefault = 50;

export interface AuditPage {
  entries: AuditEntrySummary[];
  next: number | null;
}

const filtered = (db: Kysely<AuditTables>, filter: AuditFilter) =>
  db
    .selectFrom("audit_entry")
    .selectAll()
    .$if(filter.from !== undefined, (q) => q.where("at", ">=", filter.from as string))
    .$if(filter.to !== undefined, (q) => q.where("at", "<", filter.to as string))
    .$if(filter.doneBy !== undefined, (q) => q.where("user_id", "=", filter.doneBy as string))
    .$if(filter.type !== undefined, (q) => q.where("type", "=", filter.type as string))
    .$if(filter.group !== undefined, (q) => q.where("type_group", "=", filter.group as string))
    .$if(filter.outcome !== undefined, (q) => q.where("outcome", "=", filter.outcome as string))
    .$if(filter.before !== undefined, (q) => q.where("seq", "<", filter.before as number));

// «Hecho a»: an entry with a target of that kind, that id, or both.
const doneTo = (db: Kysely<AuditTables>, filter: AuditFilter) =>
  filtered(db, filter).$if(filter.doneToKind !== undefined || filter.doneToId !== undefined, (q) =>
    q.where(({ exists, selectFrom }) =>
      exists(
        selectFrom("audit_target")
          .select("audit_target.entry_id")
          .whereRef("audit_target.entry_id", "=", "audit_entry.id")
          .$if(filter.doneToKind !== undefined, (t) => t.where("kind", "=", filter.doneToKind as string))
          .$if(filter.doneToId !== undefined, (t) => t.where("target_id", "=", filter.doneToId as string)),
      ),
    ),
  );

export const searchEntries = async (db: Kysely<AuditTables>, filter: AuditFilter): Promise<AuditPage> => {
  const limit = filter.limit ?? auditPageDefault;
  const rows = await doneTo(db, filter)
    .orderBy("seq", "desc")
    .limit(limit + 1)
    .execute();
  const page = rows.slice(0, limit);
  const targets = await readTargets(
    db,
    page.map(({ id }) => id),
  );
  return {
    entries: page.map((row) => entrySummaryOf(row, targets)),
    next: rows.length > limit ? (page.at(-1) as AuditTables["audit_entry"]).seq : null,
  };
};

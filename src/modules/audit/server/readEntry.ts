// One entry opened (ADR-0050 §9, RF-AU-19): who, what (each change in order and the summary), whom or what, when,
// where and why; null when no entry has that id.
import type { Kysely } from "kysely";
import type { AuditEntryChange, AuditEntryDetail, AuditReason } from "../shared/types";
import { entrySummaryOf, readTargets } from "./entrySummaryOf";
import type { AuditTables } from "./tables";

const readChanges = async (db: Kysely<AuditTables>, id: string): Promise<AuditEntryChange[]> => {
  const rows = await db
    .selectFrom("audit_change")
    .selectAll()
    .where("entry_id", "=", id)
    .orderBy("position")
    .execute();
  return rows.map(({ table_name, record_key, kind, fields }) => ({
    table: table_name,
    key: JSON.parse(record_key) as AuditEntryChange["key"],
    kind: kind as AuditEntryChange["kind"],
    fields: JSON.parse(fields) as AuditEntryChange["fields"],
  }));
};

export const readEntry = async (db: Kysely<AuditTables>, id: string): Promise<AuditEntryDetail | null> => {
  const row = await db.selectFrom("audit_entry").selectAll().where("id", "=", id).executeTakeFirst();
  if (row === undefined) return null;
  return {
    ...entrySummaryOf(row, await readTargets(db, [id])),
    group: row.type_group,
    where: {
      device: row.device,
      sessionRef: row.session_ref,
      ip: row.ip,
      route: row.route,
      deviceAt: row.device_at,
    },
    reasons: JSON.parse(row.reasons) as AuditReason[],
    changes: await readChanges(db, id),
  };
};

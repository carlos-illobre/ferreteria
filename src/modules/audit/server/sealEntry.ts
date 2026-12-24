// Writes one entry, its changes, its targets and the new chain head in one transaction (ADR-0050 §6, RF-AU-13).
// Raising the head's seq first takes that row's lock (also in PostgreSQL), so two actions at once seal one after
// the other, each linked to the one before. It answers about how many bytes it wrote.
import type { Kysely } from "kysely";
import type { AuditTarget } from "../shared/types";
import type { NotedChange } from "./actionContext";
import { chainHash } from "./chainHash";
import type { AuditTables } from "./tables";

export interface NewEntry {
  row: Omit<AuditTables["audit_entry"], "seq" | "prev_hash" | "hash">;
  changes: readonly NotedChange[];
  targets: readonly AuditTarget[];
}

// One target per kind and id (the first name noted), in the order the chain hashes them.
const targetRows = (entryId: string, targets: readonly AuditTarget[]): AuditTables["audit_target"][] => {
  const unique = new Map(targets.toReversed().map((target) => [`${target.kind}\n${target.id}`, target]));
  return [...unique.entries()]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([, { kind, id, name }]) => ({ entry_id: entryId, kind, target_id: id, name_then: name }));
};

const changeRows = (entryId: string, changes: readonly NotedChange[]): AuditTables["audit_change"][] =>
  changes.map(({ table, key, kind, fields }, position) => ({
    entry_id: entryId,
    position,
    table_name: table,
    record_key: JSON.stringify(key),
    kind,
    fields: JSON.stringify(fields),
  }));

export const sealEntry = (db: Kysely<AuditTables>, { row, changes, targets }: NewEntry): Promise<number> =>
  db.transaction().execute(async (trx) => {
    await trx
      .updateTable("audit_head")
      .set((eb) => ({ seq: eb("seq", "+", 1) }))
      .execute();
    const head = await trx.selectFrom("audit_head").select(["seq", "hash"]).executeTakeFirstOrThrow();
    const entry = { ...row, seq: head.seq, prev_hash: head.hash };
    const rows = { entry, changes: changeRows(row.id, changes), targets: targetRows(row.id, targets) };
    const hash = chainHash(rows);
    await trx
      .insertInto("audit_entry")
      .values({ ...entry, hash })
      .execute();
    if (rows.changes.length > 0) await trx.insertInto("audit_change").values(rows.changes).execute();
    if (rows.targets.length > 0) await trx.insertInto("audit_target").values(rows.targets).execute();
    await trx.updateTable("audit_head").set({ hash }).execute();
    return JSON.stringify(rows).length;
  });

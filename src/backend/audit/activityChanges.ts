// What a person changed by hand, as Actividad says it (RF-AU-05, RF-AU-19, ADR-0050 §8 and §9): each record by its
// table's name in words and the name of whom or what it is, each field by its name, before → after formed as the
// app writes it; what was added or taken away; a secret or personal field only that it changed (the record never
// stored its value). Ids, hashes and search texts say nothing to a person and are left out.
import type { AuditEntryChange, AuditFieldChange } from "@modules/audit/shared/types";
import type { ActivityChange, ActivityField, ActivityTarget } from "@shared/audit/types";
import { auditTables } from "@backend/app/auditTables";
import { fieldValue } from "./fieldValue";
import { paramChange } from "./paramChanges";

const isNoise = (column: string): boolean => /^id$|_id$|_hash$|^search_text$|^catalog_version$/.test(column);

const fieldOf = (column: string, name: string, change: AuditFieldChange): ActivityField => {
  if (!Array.isArray(change)) return { name, isHidden: true };
  const [before, after] = change as readonly [unknown, unknown];
  return {
    name,
    ...(before === null ? {} : { before: fieldValue(column, before) }),
    ...(after === null ? {} : { after: fieldValue(column, after) }),
  };
};

const nameOf = (target: ActivityTarget | undefined): string | null =>
  target === undefined ? null : (target.nameThen ?? target.nameNow);

// «Producto Tornillo 6 mm»: the table, and the name of the target with the record's id, if any.
const recordOf = (change: AuditEntryChange, table: string, shown: readonly ActivityTarget[]): string => {
  const id = String(Object.values(change.key ?? {})[0]);
  const name = nameOf(shown.find((one) => one.id === id));
  return name ? `${table} ${name}` : table;
};

const tableChange = (change: AuditEntryChange, shown: readonly ActivityTarget[]): ActivityChange => {
  const names = auditTables[change.table]?.names ?? { table: change.table, fields: {} };
  const fields = Object.entries(change.fields)
    .filter(([column]) => !isNoise(column))
    .map(([column, value]) => fieldOf(column, names.fields[column] ?? column, value));
  return { record: recordOf(change, names.table, shown), fields };
};

// A parameter keeps its value in its own unit: paramChanges says it.
export const activityChanges = (
  changes: readonly AuditEntryChange[],
  shown: readonly ActivityTarget[],
): ActivityChange[] =>
  changes
    .map((change) => (change.table === "param" ? paramChange(change) : tableChange(change, shown)))
    .filter((change): change is ActivityChange => change !== null);

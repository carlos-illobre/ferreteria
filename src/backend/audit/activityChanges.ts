// What a person changed by hand, as Actividad says it (RF-AU-05, RF-AU-19, ADR-0050 §8 and §9): each record by its
// table's name in words and the name of whom or what it is, each field by its name, before → after formed as the
// app writes it; what was added or taken away; a secret or personal field only that it changed (the record never
// stored its value). Ids, hashes and search texts say nothing to a person and are left out.
import type { AuditEntryChange, AuditFieldChange } from "@modules/audit/shared/types";
import type { ActivityChange, ActivityField, ActivityTarget } from "@shared/audit/types";
import { auditTables } from "@backend/app/auditTables";
import { fieldValue } from "./fieldValue";
import { paramChange } from "./paramChanges";
import { shortcutChanges } from "./shortcutChanges";

// S4 UI-18: who opened or closed is who acted («Quién»): its id says nothing more.
// A personal one comes without its value: that it changed is what there is to say (a CUIL, whose employee someone is).
const isNoise = (column: string, change: AuditFieldChange): boolean =>
  /^id$|_by$|_hash$|^search_text$|^catalog_version$/.test(column) ||
  (column.endsWith("_id") && Array.isArray(change));

type Words = Readonly<Record<string, string>> | undefined;

interface Field {
  column: string;
  name: string;
  words: Words;
}

const fieldOf = ({ column, name, words }: Field, change: AuditFieldChange): ActivityField => {
  if (!Array.isArray(change)) return { name, isHidden: true };
  const [before, after] = change as readonly [unknown, unknown];
  return {
    name,
    ...(before === null ? {} : { before: fieldValue(column, before, words) }),
    ...(after === null ? {} : { after: fieldValue(column, after, words) }),
  };
};

const nameOf = (target: ActivityTarget | undefined): string | null =>
  target === undefined ? null : (target.nameThen ?? target.nameNow);

// «Producto Tornillo 6 mm»: the table, and the name of the target with the record's id, if any; once, when the name
// already says it («Venta 0187», «Caja del 16/12»: S4 UI-18).
const recordOf = (change: AuditEntryChange, table: string, shown: readonly ActivityTarget[]): string => {
  const id = String(Object.values(change.key ?? {})[0]);
  const name = nameOf(shown.find((one) => one.id === id));
  if (!name) return table;
  const isSaid = name.toLowerCase().startsWith(table.toLowerCase());
  return isSaid ? `${name.charAt(0).toUpperCase()}${name.slice(1)}` : `${table} ${name}`;
};

// S4 UI-18: a record with nothing a person reads under it (giving a role: the phrase says it) is not shown; a write
// the record could not read stays («cambio sin detalle»).
const isShown = (change: AuditEntryChange, fields: readonly ActivityField[]): boolean =>
  fields.length > 0 || change.kind === "unknown";

const tableChange = (change: AuditEntryChange, shown: readonly ActivityTarget[]): ActivityChange | null => {
  const declared = auditTables[change.table];
  const names = declared?.names ?? { table: change.table, fields: {} };
  const fields = Object.entries(change.fields)
    .filter(([column, value]) => !isNoise(column, value))
    .map(([column, value]) =>
      fieldOf({ column, name: names.fields[column] ?? column, words: declared?.values?.[column] }, value),
    );
  return isShown(change, fields) ? { record: recordOf(change, names.table, shown), fields } : null;
};

// Those that say their change in their own words: a parameter keeps its value in its own unit.
const ownWords: Readonly<
  Record<string, (change: AuditEntryChange) => ActivityChange | ActivityChange[] | null>
> = {
  param: paramChange,
  user_shortcut: shortcutChanges,
};

export const activityChanges = (
  changes: readonly AuditEntryChange[],
  shown: readonly ActivityTarget[],
): ActivityChange[] =>
  changes
    .flatMap((change) => (ownWords[change.table] ?? tableChange)(change, shown))
    .filter((change): change is ActivityChange => change !== null);

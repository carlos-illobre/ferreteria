// The rows of a list an action changed (asFields, S11 SRV-1) as one change: { "sell.charge": ["Alt+K", "Alt+J"] }, in
// the place of the first one. A hidden value stays hidden.
import type { AuditFieldChange } from "../shared/types";
import type { NotedChange } from "./actionContext";
import type { AuditRow, TableDeclaration } from "./auditSetup";

type AsFields = NonNullable<TableDeclaration["asFields"]>;

// A column that did not change from or to no row is null on both sides.
const valueChange = (
  { kind, fields }: NotedChange,
  { value, absent }: Pick<AsFields, "value" | "absent">,
): AuditFieldChange => {
  const change = fields[value] ?? [null, null];
  if (!Array.isArray(change)) return change;
  const [before, after] = change as readonly [unknown, unknown];
  return [kind === "insert" ? absent : before, kind === "delete" ? absent : after];
};

// One row as the change of its list.
const listChange = (
  { key: rowKey, ...change }: NotedChange & { key: AuditRow },
  asFields: AsFields,
): NotedChange => {
  const { [asFields.field]: field, ...key } = rowKey;
  const fields = { [String(field)]: valueChange({ key: rowKey, ...change }, asFields) };
  return { ...change, key, kind: "update", fields };
};

const together = (before: NotedChange | undefined, change: NotedChange): NotedChange =>
  before === undefined
    ? change
    : {
        ...before,
        fields: { ...before.fields, ...change.fields },
        targets: [...before.targets, ...change.targets],
      };

const hasKey = (change: NotedChange): change is NotedChange & { key: AuditRow } => change.key !== null;

export const joinRows = (
  changes: readonly NotedChange[],
  tables: Readonly<Record<string, TableDeclaration>>,
): NotedChange[] => {
  const joined = new Map<string, NotedChange>();
  changes.forEach((change, position) => {
    const asFields = tables[change.table]?.asFields;
    // Without a key, a write the module could not read.
    if (!asFields || !hasKey(change)) {
      joined.set(String(position), change);
      return;
    }
    const ofList = listChange(change, asFields);
    const id = `${change.table} ${JSON.stringify(ofList.key)}`;
    joined.set(id, together(joined.get(id), ofList));
  });
  return [...joined.values()];
};

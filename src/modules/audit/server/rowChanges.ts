// What changed in the rows of an edited table, read before and after its write (ADR-0050 §3, RF-AU-05): a row only
// after is an insert, only before a delete, in both an update; only the fields that differ, without the ignored
// ones; a secret or personal one only as changed. A row that did not change is no change.
import type { AuditFieldChange } from "../shared/types";
import type { NotedChange } from "./actionContext";
import type { AuditRow, TableDeclaration } from "./auditSetup";

interface RowPair {
  before: AuditRow | undefined;
  after: AuditRow | undefined;
}

export const pickKey = (key: readonly string[], row: AuditRow): AuditRow =>
  Object.fromEntries(key.map((column) => [column, row[column]]));

const valueOf = (row: AuditRow | undefined, column: string): unknown => row?.[column] ?? null;

// The columns kept only as changed, and those that do not count.
const hiddenOf = ({ secret = [], personal = [] }: TableDeclaration): ReadonlySet<string> =>
  new Set([...secret, ...personal]);
const ignoredOf = ({ ignore = [] }: TableDeclaration): readonly string[] => ignore;

const changedFields = (declaration: TableDeclaration, pair: RowPair): Record<string, AuditFieldChange> => {
  const hidden = hiddenOf(declaration);
  const ignored = ignoredOf(declaration);
  const columns = new Set([pair.before, pair.after].flatMap((row) => Object.keys(row ?? {})));
  const fields: Record<string, AuditFieldChange> = {};
  for (const column of [...columns].filter((name) => !ignored.includes(name))) {
    const was = valueOf(pair.before, column);
    const is = valueOf(pair.after, column);
    if (was !== is) fields[column] = hidden.has(column) ? { changed: true } : [was, is];
  }
  return fields;
};

const kindOf = ({ before, after }: RowPair): NotedChange["kind"] => {
  if (before === undefined) return "insert";
  return after === undefined ? "delete" : "update";
};

const changeOf = (table: string, declaration: TableDeclaration, pair: RowPair): NotedChange[] => {
  const fields = changedFields(declaration, pair);
  if (Object.keys(fields).length === 0) return [];
  // A pair always has one of its rows.
  const row = (pair.after ?? pair.before) as AuditRow;
  const key = pickKey(declaration.key, row);
  return [{ table, key, kind: kindOf(pair), fields, targets: declaration.targetsOf(row) }];
};

export const rowChanges = (
  table: string,
  declaration: TableDeclaration,
  rows: { before: readonly AuditRow[]; after: readonly AuditRow[] },
): NotedChange[] => {
  const keyText = (row: AuditRow): string => JSON.stringify(declaration.key.map((column) => row[column]));
  const before = new Map(rows.before.map((row) => [keyText(row), row]));
  const after = new Map(rows.after.map((row) => [keyText(row), row]));
  const keys = new Set([...before.keys(), ...after.keys()]);
  return [...keys].flatMap((key) =>
    changeOf(table, declaration, { before: before.get(key), after: after.get(key) }),
  );
};

// The rows an action deletes and brings back with the same key (isReplaced, S4 SRV-11): one change each, with only
// what differs, and none when nothing does, so saving a long list for one line does not store all of them.
import type { AuditFieldChange } from "../shared/types";
import type { NotedChange } from "./actionContext";
import type { TableDeclaration } from "./auditSetup";

type Fields = NotedChange["fields"];

const beforeOf = (change: AuditFieldChange | undefined): unknown =>
  Array.isArray(change) ? (change as readonly unknown[])[0] : null;
const afterOf = (change: AuditFieldChange | undefined): unknown =>
  Array.isArray(change) ? (change as readonly unknown[])[1] : null;

// A hidden column says only that it changed, and stays so.
const isHidden = (change: AuditFieldChange | undefined): boolean =>
  change !== undefined && !Array.isArray(change);

const fieldsOf = (deleted: Fields, inserted: Fields): Fields => {
  const fields: Record<string, AuditFieldChange> = {};
  for (const column of new Set([...Object.keys(deleted), ...Object.keys(inserted)])) {
    const pair = [beforeOf(deleted[column]), afterOf(inserted[column])] as const;
    if (isHidden(deleted[column]) || isHidden(inserted[column])) fields[column] = { changed: true };
    else if (pair[0] !== pair[1]) fields[column] = pair;
  }
  return fields;
};

export const mergeReplaced = (
  changes: readonly NotedChange[],
  tables: Readonly<Record<string, TableDeclaration>>,
): NotedChange[] => {
  const keyOf = ({ table, key }: NotedChange): string => `${table} ${JSON.stringify(key)}`;
  const isOf = (change: NotedChange, kind: NotedChange["kind"]): boolean =>
    change.kind === kind && tables[change.table]?.isReplaced === true;
  const back = new Map(changes.filter((one) => isOf(one, "insert")).map((one) => [keyOf(one), one]));
  const merged = new Set<NotedChange>();
  const kept = changes.flatMap((change) => {
    const inserted = isOf(change, "delete") ? back.get(keyOf(change)) : undefined;
    if (inserted === undefined) return [change];
    merged.add(inserted);
    const fields = fieldsOf(change.fields, inserted.fields);
    return Object.keys(fields).length === 0 ? [] : [{ ...inserted, kind: "update" as const, fields }];
  });
  return kept.filter((change) => !merged.has(change));
};

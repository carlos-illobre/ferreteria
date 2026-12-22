// The keys of the rows an insert brings (ADR-0050 §3: every insert carries its id), read from its values node; the
// other columns are read back from the table. undefined when a key is missing or is not a plain value.
import {
  PrimitiveValueListNode,
  ValueNode,
  ValuesNode,
  type InsertQueryNode,
  type OperationNode,
  type ValuesItemNode,
} from "kysely";
import type { AuditRow } from "./auditSetup";

const valueAt = (item: ValuesItemNode, index: number): { value: unknown } | undefined => {
  if (index < 0) return undefined;
  if (PrimitiveValueListNode.is(item)) return { value: item.values[index] };
  // index is one of the insert's columns, so every row has a node there.
  const node = item.values[index] as OperationNode;
  return ValueNode.is(node) ? { value: node.value } : undefined;
};

const keyOf = (
  item: ValuesItemNode,
  columns: readonly string[],
  key: readonly string[],
): AuditRow | undefined => {
  const row: Record<string, unknown> = {};
  for (const column of key) {
    const found = valueAt(item, columns.indexOf(column));
    if (found === undefined) return undefined;
    row[column] = found.value;
  }
  return row;
};

export const insertedRows = (node: InsertQueryNode, key: readonly string[]): AuditRow[] | undefined => {
  const columns = (node.columns ?? []).map(({ column }) => column.name);
  if (node.values === undefined || !ValuesNode.is(node.values)) return undefined;
  const rows = node.values.values.map((item) => keyOf(item, columns, key));
  return rows.every((row) => row !== undefined) ? (rows as AuditRow[]) : undefined;
};

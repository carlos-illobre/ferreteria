// Which rows a write of an edited table may touch, read from its Kysely node (ADR-0050 §3): an update or a delete,
// those its where selects; an insert (also one that collides and updates), those with the keys its values bring.
// What the module cannot read this way (raw SQL, merge, insert from a select, a write over joins or a key that
// changes) is unreadable. A write of any other table is null: it passes untouched.
import {
  AliasNode,
  type ColumnNode,
  type ColumnUpdateNode,
  DeleteQueryNode,
  InsertQueryNode,
  MergeQueryNode,
  RawNode,
  TableNode,
  UpdateQueryNode,
  type OperationNode,
  type RootOperationNode,
} from "kysely";
import type { AuditRow, TableDeclaration } from "./auditSetup";
import { insertedRows } from "./insertedRows";

export interface WritePlan {
  table: string;
  // The node the reads select from (the write's own, alias included) and the filter of the rows it may touch.
  from: OperationNode;
  where: OperationNode | undefined;
  inserted: readonly AuditRow[];
}

export type Plan = WritePlan | { unreadable: string; table: string } | null;

type Tables = Readonly<Record<string, TableDeclaration>>;

// A plain table, aliased or not; anything else (a raw expression) is no table the module knows.
const nameOf = (node: OperationNode): string | undefined => {
  const table = AliasNode.is(node) ? node.node : node;
  return TableNode.is(table) ? table.table.identifier.name : undefined;
};

const insertPlan = (node: InsertQueryNode, table: string, declaration: TableDeclaration): Plan => {
  const rows = insertedRows(node, declaration.key);
  if (rows === undefined) return { unreadable: "an insert without its keys in plain values", table };
  return { table, from: node.into as TableNode, where: undefined, inserted: rows };
};

const updatePlan = (node: UpdateQueryNode, table: string, declaration: TableDeclaration): Plan => {
  // Kysely gives every update its set, and names each column with a ColumnNode.
  const setsKey = (node.updates as readonly ColumnUpdateNode[]).some(({ column }) =>
    declaration.key.includes((column as ColumnNode).column.name),
  );
  const overOthers = [node.from, node.joins, node.with].some((part) => part !== undefined);
  if (overOthers || setsKey) return { unreadable: "an update over other tables or of its key", table };
  return { table, from: node.table as OperationNode, where: node.where?.where, inserted: [] };
};

const deletePlan = (node: DeleteQueryNode, table: string): Plan => {
  const overOthers = [node.using, node.joins, node.with].some((part) => part !== undefined);
  if (overOthers || node.from.froms.length > 1) return { unreadable: "a delete over other tables", table };
  return { table, from: node.from.froms[0] as OperationNode, where: node.where?.where, inserted: [] };
};

const rawText = (node: RawNode): string => node.sqlFragments.join(" ");

export const writesRaw = (node: RawNode): boolean =>
  /\b(insert|update|delete|replace)\b/i.test(rawText(node));

// Raw SQL that writes and names an edited table.
const rawPlan = (node: RawNode, edits: ReadonlySet<string>): Plan => {
  if (!writesRaw(node)) return null;
  const text = rawText(node);
  const table = [...edits].find((name) => new RegExp(`\\b${name}\\b`, "i").test(text));
  return table === undefined ? null : { unreadable: "raw SQL", table };
};

// Kysely gives every insert, merge and update its table and every delete at least one.
const tableOf = (node: RootOperationNode): string | undefined => {
  if (InsertQueryNode.is(node) || MergeQueryNode.is(node)) return nameOf(node.into as OperationNode);
  if (UpdateQueryNode.is(node)) return nameOf(node.table as OperationNode);
  return DeleteQueryNode.is(node) ? nameOf(node.from.froms[0] as OperationNode) : undefined;
};

const queryPlan = (node: RootOperationNode, table: string, declaration: TableDeclaration): Plan => {
  if (InsertQueryNode.is(node)) return insertPlan(node, table, declaration);
  if (UpdateQueryNode.is(node)) return updatePlan(node, table, declaration);
  if (DeleteQueryNode.is(node)) return deletePlan(node, table);
  return { unreadable: "a merge", table };
};

// Every table in edits is declared: audit(...) throws on one that is not.
export const planOf = (node: RootOperationNode, edits: ReadonlySet<string>, tables: Tables): Plan => {
  if (RawNode.is(node)) return rawPlan(node, edits);
  const table = tableOf(node);
  if (table === undefined || !edits.has(table)) return null;
  return queryPlan(node, table, tables[table] as TableDeclaration);
};

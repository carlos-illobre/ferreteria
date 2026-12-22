// The reads around a write of an edited table (ADR-0050 §3): select every column of the rows a filter takes, on
// the write's own connection, so inside its transaction. Built as Kysely nodes and compiled by the host's dialect:
// no SQL text, so it reads the same in any engine (RNF-26).
import {
  AndNode,
  BinaryOperationNode,
  ColumnNode,
  OperatorNode,
  OrNode,
  QueryNode,
  ReferenceNode,
  SelectionNode,
  SelectQueryNode,
  ValueNode,
  createQueryId,
  type DatabaseConnection,
  type OperationNode,
  type QueryCompiler,
} from "kysely";
import type { AuditRow } from "./auditSetup";

export interface RowReader {
  connection: DatabaseConnection;
  compiler: QueryCompiler;
}

// (k1 = ? and k2 = ?) or (…), one group per row; rows and key are never empty.
export const keysMatch = (key: readonly string[], rows: readonly AuditRow[]): OperationNode =>
  rows
    .map((row) =>
      key
        .map((column): OperationNode =>
          BinaryOperationNode.create(
            ReferenceNode.create(ColumnNode.create(column)),
            OperatorNode.create("="),
            ValueNode.create(row[column]),
          ),
        )
        .reduce((left, right) => AndNode.create(left, right)),
    )
    .reduce((left, right) => OrNode.create(left, right));

// where undefined: every row of the table (an update or a delete without a filter).
export const readRows = async (
  { connection, compiler }: RowReader,
  from: OperationNode,
  where: OperationNode | undefined,
): Promise<AuditRow[]> => {
  const select = SelectQueryNode.cloneWithSelections(SelectQueryNode.createFrom([from]), [
    SelectionNode.createSelectAll(),
  ]);
  const node = where === undefined ? select : QueryNode.cloneWithWhere(select, where);
  const { rows } = await connection.executeQuery<AuditRow>(compiler.compileQuery(node, createQueryId()));
  return rows;
};

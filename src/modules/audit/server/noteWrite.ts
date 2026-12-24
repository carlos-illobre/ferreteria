// Before and after of one insert, colliding insert, update or delete of an edited table (ADR-0050 §3, RF-AU-05):
// inside an open action, read the rows it may touch, run it, read them again by their keys and note what changed,
// in the same transaction. Outside an action, or for a table the action does not edit, it only runs. A write the
// module cannot read throws when strict; otherwise it is noted as a change without detail and the write runs.
import {
  RawNode,
  SelectQueryNode,
  type CompiledQuery,
  type DatabaseConnection,
  type QueryCompiler,
  type QueryResult,
} from "kysely";
import { keepChanges, type ActionContext } from "./actionContext";
import type { TableDeclaration } from "./auditSetup";
import type { WriteWatch } from "./auditedDialect";
import { keysMatch, readRows } from "./readRows";
import { pickKey, rowChanges } from "./rowChanges";
import { planOf, writesRaw, type WritePlan } from "./writePlan";

type Watch = WriteWatch & { compiler: QueryCompiler };

export interface WriteSite {
  connection: DatabaseConnection;
  query: CompiledQuery;
  watch: Watch;
}

interface Unreadable {
  action: ActionContext;
  watch: WriteWatch;
  table: string;
  connection: DatabaseConnection;
  why: string;
}

export const unreadable = ({ action, watch, table, connection, why }: Unreadable): void => {
  if (watch.strict) throw new Error(`Audit cannot read ${why} on ${table}.`);
  keepChanges(action, connection, [{ table, key: null, kind: "unknown", fields: {}, targets: [] }]);
};

const noteRows = async <R>(
  { site, action, plan }: { site: WriteSite; action: ActionContext; plan: WritePlan },
  run: () => Promise<QueryResult<R>>,
): Promise<QueryResult<R>> => {
  const { connection, watch } = site;
  const reader = { connection, compiler: watch.compiler };
  const declaration = watch.tables[plan.table] as TableDeclaration;
  const filter = plan.inserted.length > 0 ? keysMatch(declaration.key, plan.inserted) : plan.where;
  const before = await readRows(reader, plan.from, filter);
  const result = await run();
  const keys = [...before.map((row) => pickKey(declaration.key, row)), ...plan.inserted];
  const after = keys.length > 0 ? await readRows(reader, plan.from, keysMatch(declaration.key, keys)) : [];
  keepChanges(action, connection, rowChanges(plan.table, declaration, { before, after }));
  return result;
};

const isWriting = (query: CompiledQuery): boolean => {
  const { query: node } = query;
  if (RawNode.is(node)) return writesRaw(node);
  return !SelectQueryNode.is(node);
};

// A write of a table the action does not edit has no detail, but it is an effect (S4 SRV-14).
const noteOther = async <R>(
  action: ActionContext,
  query: CompiledQuery,
  run: () => Promise<QueryResult<R>>,
): Promise<QueryResult<R>> => {
  const result = await run();
  const touched = Number(result.numAffectedRows ?? result.rows.length);
  if (touched > 0 && isWriting(query)) action.hasOtherWrites = true;
  return result;
};

export const noteWrite = async <R>(
  site: WriteSite,
  run: () => Promise<QueryResult<R>>,
): Promise<QueryResult<R>> => {
  const action = site.watch.storage.getStore();
  if (action === undefined) return run();
  const plan = planOf(site.query.query, action.edits, site.watch.tables);
  if (plan === null) return noteOther(action, site.query, run);
  if ("unreadable" in plan) {
    unreadable({
      action,
      watch: site.watch,
      table: plan.table,
      connection: site.connection,
      why: plan.unreadable,
    });
    return run();
  }
  return noteRows({ site, action, plan }, run);
};

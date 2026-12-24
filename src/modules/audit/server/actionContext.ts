// The open action (ADR-0050 §3): what audit(...) keeps in AsyncLocalStorage only while the handler runs, so the
// driver, auditSummary and notePermission reach it without being passed anything. Outside it, nothing is noted.
import type { AsyncLocalStorage } from "node:async_hooks";
import type { DatabaseConnection } from "kysely";
import type { AuditFieldChange, AuditTarget } from "../shared/types";
import type { AuditRow } from "./auditSetup";

// One changed row of an edited table; unknown is a write the module could not read («cambio sin detalle»).
export interface NotedChange {
  table: string;
  key: AuditRow | null;
  kind: "insert" | "update" | "delete" | "unknown";
  fields: Readonly<Record<string, AuditFieldChange>>;
  targets: readonly AuditTarget[];
}

export interface ActionContext {
  type: string;
  edits: ReadonlySet<string>;
  // Changes kept: written outside a transaction, or in one already committed.
  changes: NotedChange[];
  // Whether it wrote rows of a table it does not edit: the system's part of the action.
  hasOtherWrites: boolean;
  // auditSummary said it counts although nothing changed.
  isStep: boolean;
  // Changes of each open transaction, by its connection: kept on commit, dropped on rollback.
  open: Map<DatabaseConnection, NotedChange[]>;
  counts: Record<string, number>;
  targets: AuditTarget[];
  permissions: string[];
  // A refusal auditSummary named; null while none did.
  rejected: string | null;
}

export type ActionStorage = AsyncLocalStorage<ActionContext>;

export const newAction = (type: string, edits: readonly string[]): ActionContext => ({
  type,
  edits: new Set(edits),
  changes: [],
  hasOtherWrites: false,
  isStep: false,
  open: new Map(),
  counts: {},
  targets: [],
  permissions: [],
  rejected: null,
});

export const keepChanges = (
  action: ActionContext,
  connection: DatabaseConnection,
  changes: readonly NotedChange[],
): void => {
  (action.open.get(connection) ?? action.changes).push(...changes);
};

// The end of a transaction of the action: its changes stay when it committed.
export const settleTransaction = (
  action: ActionContext | undefined,
  connection: DatabaseConnection,
  committed: boolean,
): void => {
  const pending = action?.open.get(connection);
  if (action === undefined || pending === undefined) return;
  action.open.delete(connection);
  if (committed) action.changes.push(...pending);
};

// The module's one entry point (ADR-0050 §2): createAudit(setup) gives the route guard, the one call business code
// makes (auditSummary), the hook a permission check calls when it lets one through (notePermission), the test of
// the host's route walk (isAuditGuard) and the wrapper of the host's dialect, all sharing one open-action context.
import { AsyncLocalStorage } from "node:async_hooks";
import type { Env } from "hono";
import type { Dialect } from "kysely";
import type { AuditSummary } from "../shared/types";
import type { ActionContext } from "./actionContext";
import type { AuditSetup } from "./auditSetup";
import { auditedDialect } from "./auditedDialect";
import { createAuditGuard, type AuditGuard } from "./auditGuard";

export interface AuditKit<E extends Env> {
  audit: AuditGuard<E>;
  // What the action made the system change (ADR-0050 §1); outside an action it does nothing (strict: throws).
  auditSummary: (summary: AuditSummary) => void;
  // A permission that let the open action through, for its reasons (ADR-0050 §4); outside an action, nothing.
  notePermission: (permission: string) => void;
  isAuditGuard: (handler: unknown) => boolean;
  auditedDialect: (dialect: Dialect) => Dialect;
}

const addCounts = (action: ActionContext, counts: Readonly<Record<string, number>>): void => {
  for (const [name, count] of Object.entries(counts))
    action.counts[name] = (action.counts[name] ?? 0) + count;
};

const knownType = <E extends Env>(setup: AuditSetup<E>, type: string): string => {
  if (!setup.catalog.has(type)) throw new Error(`auditSummary names unknown type ${type}.`);
  return type;
};

const noteStep = (action: ActionContext, { isStep = false }: AuditSummary): void => {
  action.isStep ||= isStep;
};

const addSummary = <E extends Env>(
  setup: AuditSetup<E>,
  action: ActionContext,
  summary: AuditSummary,
): void => {
  action.type = knownType(setup, summary.type ?? action.type);
  action.rejected = summary.rejected ?? action.rejected;
  action.targets.push(...(summary.targets ?? []));
  addCounts(action, summary.counts ?? {});
  noteStep(action, summary);
};

export const createAudit = <E extends Env>(setup: AuditSetup<E>): AuditKit<E> => {
  const storage = new AsyncLocalStorage<ActionContext>();
  const guards = new WeakSet<object>();
  return {
    audit: createAuditGuard(setup, storage, guards),
    auditSummary: (summary) => {
      const action = storage.getStore();
      if (action !== undefined) addSummary(setup, action, summary);
      else if (setup.strict) throw new Error("auditSummary was called outside a route with audit(...).");
    },
    notePermission: (permission) => {
      const action = storage.getStore();
      if (action !== undefined && !action.permissions.includes(permission))
        action.permissions.push(permission);
    },
    isAuditGuard: (handler) => typeof handler === "function" && guards.has(handler),
    auditedDialect: (dialect) =>
      auditedDialect(dialect, { storage, tables: setup.tables, strict: setup.strict }),
  };
};

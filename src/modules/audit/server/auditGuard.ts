// audit(type, { edits }): the handler every route that changes something declares right after its permission
// (ADR-0050 §1, RF-AU-01). It reads why first, so ending the session midway never leaves an action without its entry
// (S4 SRV-1), opens the action's context only while the handler runs, then writes one entry: done, or rejected with its
// answer's code (RF-AU-10), with what was noted. Nothing is written without a person, of a type declared isNeverRecorded
// or when the host's skip says so (RF-AU-02, ADR-0050 §4). A type or table the setup does not declare throws when declared.
import type { Context, Env, MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import type { AuditReason, AuditTypeDeclaration, AuditTypeId } from "../shared/types";
import { newAction, type ActionContext, type ActionStorage } from "./actionContext";
import type { AuditEnding, AuditSetup } from "./auditSetup";
import { joinRows } from "./joinRows";
import { mergeReplaced } from "./mergeReplaced";
import { sealEntry } from "./sealEntry";

export interface AuditOptions {
  // The tables the person changes directly with this action: their before and after are kept (ADR-0050 §3).
  edits?: readonly string[];
}

export type AuditGuard<E extends Env> = (type: AuditTypeId, options?: AuditOptions) => MiddlewareHandler<E>;

// The code of an error answer ({ code, message }, as the host answers its refusals), if it has one; a refusal
// auditSummary named stands for the code of an answer that is no error, and makes it rejected.
const endingOf = async (
  response: Response,
  rejected: string | null,
): Promise<AuditEnding & { outcome: "done" | "rejected" }> => {
  const { status } = response;
  if (status < 400) return { status, code: rejected, outcome: rejected === null ? "done" : "rejected" };
  const body: unknown = await response
    .clone()
    .json()
    .catch(() => null);
  const code = (body as { code?: unknown } | null)?.code;
  return { status, code: typeof code === "string" ? code : null, outcome: "rejected" };
};

type Reasons = (permissions: readonly string[]) => readonly AuditReason[];

type Ending = Awaited<ReturnType<typeof endingOf>>;

// Well done, with tables to change, and it changed none: no action (S4 SRV-14).
const didNothing = ({ edits, isStep }: ActionContext, { outcome }: Ending): boolean =>
  outcome === "done" && edits.size > 0 && !isStep;

// Whether this entry is left out: never with something changed or written, which always leaves its entry (S4 SRV-1).
// Otherwise, what the host skips and what it has too many of.
const isLeftOut = async <E extends Env>(
  c: Context<E>,
  setup: AuditSetup<E>,
  { action, ending }: { action: ActionContext; ending: Ending },
): Promise<boolean> => {
  if (action.changes.length > 0 || action.hasOtherWrites) return false;
  return didNothing(action, ending) || setup.skip(c, ending) || setup.isTooMany(c, action.type);
};

const summaryOf = ({ counts }: ActionContext): string | null =>
  Object.keys(counts).length > 0 ? JSON.stringify({ counts }) : null;

const writeEntry = async <E extends Env>(
  c: Context<E>,
  setup: AuditSetup<E>,
  { action, reasonsFor }: { action: ActionContext; reasonsFor: Reasons },
) => {
  const { group, isNeverRecorded } = setup.catalog.get(action.type) as AuditTypeDeclaration;
  const userId = isNeverRecorded ? null : setup.whoOf(c);
  if (userId === null) return;
  action.changes = joinRows(mergeReplaced(action.changes, setup.tables), setup.tables);
  const ending = await endingOf(c.res, action.rejected);
  if (await isLeftOut(c, setup, { action, ending })) return;
  const where = setup.whereOf(c);
  const row = {
    id: setup.newId(c),
    at: setup.now(c),
    user_id: userId,
    session_ref: where.sessionRef,
    device: where.device,
    ip: where.ip,
    route: where.route,
    type: action.type,
    type_group: group,
    device_at: where.deviceAt,
    reasons: JSON.stringify(reasonsFor(action.permissions)),
    outcome: ending.outcome,
    outcome_code: ending.code,
    summary: summaryOf(action),
  };
  const targets = [...action.changes.flatMap((change) => change.targets), ...action.targets];
  setup.onWritten(c, await sealEntry(setup.dbOf(c), { row, changes: action.changes, targets }));
};

const checkDeclared = <E extends Env>(
  setup: AuditSetup<E>,
  type: AuditTypeId,
  edits: readonly string[],
): void => {
  if (!setup.catalog.has(type)) throw new Error(`Route audit names unknown type ${type}.`);
  const unknown = edits.find((table) => setup.tables[table] === undefined);
  if (unknown !== undefined) throw new Error(`Route audit of ${type} edits undeclared table ${unknown}.`);
};

export const createAuditGuard =
  <E extends Env>(setup: AuditSetup<E>, storage: ActionStorage, guards: WeakSet<object>): AuditGuard<E> =>
  (type, { edits = [] } = {}) => {
    checkDeclared(setup, type, edits);
    const handler = createMiddleware<E>(async (c, next) => {
      const action = newAction(type, edits);
      const reasonsFor = await setup.reasonsOf(c);
      await storage.run(action, next);
      await writeEntry(c, setup, { action, reasonsFor }).catch((error: unknown) =>
        setup.onUnwritten(c, { error, type: action.type }),
      );
    });
    guards.add(handler);
    return handler;
  };

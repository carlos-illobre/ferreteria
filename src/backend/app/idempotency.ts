// Idempotency-Key (ADR-0028 §6): an action retried with the same key gets the first answer, without
// running again, for 24 h. The key is reserved before running, so a retry that arrives while the first try
// still runs gets 409 instead of a second sale. A server failure frees the key for the next retry, and so does a
// refusal that asks to confirm who acts (RF-US-29): nothing ran, and the same request goes again once confirmed.
// The key is bound to its user, method and path: the same key on another action is refused (422), never answered
// with another action's answer.
import type { Context } from "hono";
import { createMiddleware } from "hono/factory";
import { AccessError } from "@modules/access/server/accessError";
import type { AppEnv } from "./appEnv";
import { ApiError } from "@modules/request-guard/server/apiError";
import { isRead } from "./isRead";

const keptMs = 24 * 60 * 60 * 1000;

const requestOf = (c: Context<AppEnv>): string => `${c.req.method} ${c.req.path}`;

// Reserves the key; false when it was already used in the last 24 h.
const reserve = async (c: Context<AppEnv>, key: string): Promise<boolean> => {
  const { db, clock, session } = c.var;
  const now = clock();
  await db
    .deleteFrom("idempotency")
    .where("created_at", "<", new Date(now.getTime() - keptMs).toISOString())
    .execute();
  const { numInsertedOrUpdatedRows } = await db
    .insertInto("idempotency")
    .values({
      user_id: session.userId,
      key,
      request: requestOf(c),
      status: null,
      body: null,
      created_at: now.toISOString(),
    })
    .onConflict((conflict) => conflict.doNothing())
    .executeTakeFirstOrThrow();
  return numInsertedOrUpdatedRows === 1n;
};

const replay = async (c: Context<AppEnv>, key: string): Promise<Response> => {
  const saved = await c.var.db
    .selectFrom("idempotency")
    .select(["request", "status", "body"])
    .where("user_id", "=", c.var.session.userId)
    .where("key", "=", key)
    .executeTakeFirstOrThrow();
  if (saved.request !== requestOf(c))
    throw new ApiError(422, "idempotency_key_reused", "This key was used for another action.");
  if (saved.status === null)
    throw new ApiError(409, "idempotency_in_progress", "The first try is still running.");
  return new Response(saved.body, { status: saved.status, headers: { "Content-Type": "application/json" } });
};

const isConfirmNeeded = (error: Error | undefined): boolean =>
  error instanceof AccessError && error.refusal.code === "confirm_needed";

const settle = async (c: Context<AppEnv>, key: string): Promise<void> => {
  const { db, session } = c.var;
  if (c.res.status >= 500 || isConfirmNeeded(c.error)) {
    await db.deleteFrom("idempotency").where("user_id", "=", session.userId).where("key", "=", key).execute();
    return;
  }
  await db
    .updateTable("idempotency")
    .set({ status: c.res.status, body: await c.res.clone().text() })
    .where("user_id", "=", session.userId)
    .where("key", "=", key)
    .execute();
};

export const idempotency = createMiddleware<AppEnv>(async (c, next) => {
  if (isRead(c.req.method)) return next();
  const key = c.req.header("Idempotency-Key");
  if (!key) throw new ApiError(400, "idempotency_key_missing", "An action needs its Idempotency-Key.");
  if (!(await reserve(c, key))) return replay(c, key);
  await next();
  await settle(c, key);
});

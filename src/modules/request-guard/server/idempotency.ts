// Idempotency-Key (ADR-0028 §6, ADR-0054 §2): an action retried with the same key gets the first answer, without
// running again, for keptMs (24 h unless the host says otherwise). The key is reserved per user before running, so
// a retry that arrives while the first try still runs gets 409 instead of a second sale. A server failure frees the
// key for the next retry, and so does a refusal the host's freesKey names (one that did nothing and will be repeated
// as it is, RF-US-29). The key is bound to its method and path: the same key on another action is refused (422),
// never answered with another action's answer. Runs after the host's session check: it needs who asks.
import type { Context, Env, MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import type { Kysely } from "kysely";
import { guardCodes, idempotencyKeyHeader } from "../shared/protocol";
import { ApiError } from "./apiError";
import { isRead } from "./isRead";
import type { IdempotencyTables } from "./tables";

export const defaultKeptMs = 24 * 60 * 60 * 1000;

export interface IdempotencyOptions<E extends Env> {
  dbOf: (c: Context<E>) => Kysely<IdempotencyTables>;
  userIdOf: (c: Context<E>) => string;
  nowOf: (c: Context<E>) => Date;
  freesKey?: (error: Error) => boolean;
  keptMs?: number;
}

interface Claim {
  db: Kysely<IdempotencyTables>;
  userId: string;
  key: string;
  request: string;
}

// Reserves the key; false when it was already used within keptMs.
const reserve = async (claim: Claim, now: Date, keptMs: number): Promise<boolean> => {
  const { db, userId, key, request } = claim;
  await db
    .deleteFrom("idempotency")
    .where("created_at", "<", new Date(now.getTime() - keptMs).toISOString())
    .execute();
  const { numInsertedOrUpdatedRows } = await db
    .insertInto("idempotency")
    .values({ user_id: userId, key, request, status: null, body: null, created_at: now.toISOString() })
    .onConflict((conflict) => conflict.doNothing())
    .executeTakeFirstOrThrow();
  return numInsertedOrUpdatedRows === 1n;
};

const replay = async ({ db, userId, key, request }: Claim): Promise<Response> => {
  const saved = await db
    .selectFrom("idempotency")
    .select(["request", "status", "body"])
    .where("user_id", "=", userId)
    .where("key", "=", key)
    .executeTakeFirstOrThrow();
  if (saved.request !== request)
    throw new ApiError(422, guardCodes.idempotencyKeyReused, "This key was used for another action.");
  if (saved.status === null)
    throw new ApiError(409, guardCodes.idempotencyInProgress, "The first try is still running.");
  return new Response(saved.body, { status: saved.status, headers: { "Content-Type": "application/json" } });
};

// Keeps the answer, or frees the key when the action must be able to run again.
const settle = async ({ db, userId, key }: Claim, answer: Response, frees: boolean): Promise<void> => {
  if (frees) {
    await db.deleteFrom("idempotency").where("user_id", "=", userId).where("key", "=", key).execute();
    return;
  }
  await db
    .updateTable("idempotency")
    .set({ status: answer.status, body: await answer.clone().text() })
    .where("user_id", "=", userId)
    .where("key", "=", key)
    .execute();
};

// A server failure, or a refusal the host says will be repeated as it is, must let the action run again.
const freesAfter = (c: Context, freesKey: (error: Error) => boolean): boolean =>
  c.res.status >= 500 || (c.error !== undefined && freesKey(c.error));

export const createIdempotency = <E extends Env>({
  dbOf,
  userIdOf,
  nowOf,
  freesKey = () => false,
  keptMs = defaultKeptMs,
}: IdempotencyOptions<E>): MiddlewareHandler<E> =>
  createMiddleware<E>(async (c, next) => {
    if (isRead(c.req.method)) return next();
    const key = c.req.header(idempotencyKeyHeader);
    if (!key)
      throw new ApiError(400, guardCodes.idempotencyKeyMissing, "An action needs its Idempotency-Key.");
    const claim = { db: dbOf(c), userId: userIdOf(c), key, request: `${c.req.method} ${c.req.path}` };
    if (!(await reserve(claim, nowOf(c), keptMs))) return replay(claim);
    await next();
    await settle(claim, c.res, freesAfter(c, freesKey));
  });

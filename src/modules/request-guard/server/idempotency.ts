// Idempotency-Key (ADR-0028 §6, ADR-0054 §2): an action retried with the same key gets the first answer, without
// running again, for keptMs (24 h unless the host says otherwise). The key is reserved per user before running, so
// a retry that arrives while the first try still runs gets 409 instead of a second sale. A server failure frees the
// key for the next retry, and so does a refusal the host's freesKey names (one that did nothing and will be repeated
// as it is, RF-US-29). The key is bound to its method, its whole address (path and query) and its body (its size and
// SHA-256): the same key on another action, or on the same one with other data, is refused (422), never answered with
// another action's answer (S6 SRV-5). A JSON body is read first; a file, as the action reads it (raiseBodyLimit
// first), and a retry of a file is read up to the size of the first one. One left without an answer by a process that
// died is refused apart where the host asks for it (saysUnanswered, releaseUnanswered). Runs after the host's session check: it needs who asks.
import type { Context, Env, MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import type { Kysely } from "kysely";
import { guardCodes, idempotencyKeyHeader } from "../shared/protocol";
import { ApiError } from "./apiError";
import { isRead } from "./isRead";
import { addressOf, bodyPrint, firstPrint, retryPrint } from "./requestPrint";
import type { IdempotencyTables } from "./tables";
import { trimAnswers } from "./trimAnswers";

export const defaultKeptMs = 24 * 60 * 60 * 1000;

// S5 SRV-5: a key of up to keyMax letters, digits and hyphens (a UUID is 36), and at most keysPerUser answers kept
// per account (past them the oldest goes: a genuine retry comes seconds or minutes after its first try).
export interface IdempotencyLimits {
  keyMax: number;
  keysPerUser: number;
}

export const defaultIdempotencyLimits: IdempotencyLimits = { keyMax: 64, keysPerUser: 2000 };

export interface IdempotencyOptions<E extends Env> {
  dbOf: (c: Context<E>) => Kysely<IdempotencyTables>;
  userIdOf: (c: Context<E>) => string;
  nowOf: (c: Context<E>) => Date;
  freesKey?: (error: Error) => boolean;
  // The actions («POST /api/x/read») whose retry hears that the first try died (idempotency_unanswered). Of the others it hears what
  // every client knows, that it is not known whether it was done: a page that does not know the code would take it as refused.
  saysUnanswered?: readonly string[];
  keptMs?: number;
  // The instant before which an answer may be forgotten (null: none yet), for a host that does not trust its clock: gone
  // ahead, it would forget one whose retry is still to come, and the action would run twice. keptMs before now, unless said.
  forgetBefore?: (c: Context<E>) => Promise<Date | null>;
  limits?: IdempotencyLimits;
}

interface Claim {
  db: Kysely<IdempotencyTables>;
  userId: string;
  key: string;
  request: string;
}

// Reserves the key; false when it was already used within keptMs.
const reserve = async (claim: Claim, now: Date, before: Date | null): Promise<boolean> => {
  const { db, userId, key, request } = claim;
  if (before) await db.deleteFrom("idempotency").where("created_at", "<", before.toISOString()).execute();
  const { numInsertedOrUpdatedRows } = await db
    .insertInto("idempotency")
    .values({ user_id: userId, key, request, status: null, body: null, created_at: now.toISOString() })
    .onConflict((conflict) => conflict.doNothing())
    .executeTakeFirstOrThrow();
  return numInsertedOrUpdatedRows === 1n;
};

const reused = (): ApiError =>
  new ApiError(422, guardCodes.idempotencyKeyReused, "This key was used for another action.");

const idOf = ({ userId, key }: Claim): string => `${userId} ${key}`;
const unanswered = (isWaiting: boolean): ApiError =>
  isWaiting
    ? new ApiError(409, guardCodes.idempotencyInProgress, "The first try is still running.")
    : new ApiError(409, guardCodes.idempotencyUnanswered, "The first try ended without an answer.");

const replay = async (c: Context, claim: Claim, isWaiting: boolean): Promise<Response> => {
  const { db, userId, key, request } = claim;
  const saved = await db
    .selectFrom("idempotency")
    .select(["request", "status", "body"])
    .where("user_id", "=", userId)
    .where("key", "=", key)
    .executeTakeFirstOrThrow();
  const stored = String(saved.request);
  if (!stored.startsWith(`${request} `) && stored !== request) throw reused();
  if (saved.status === null) throw unanswered(isWaiting);
  if (stored !== (await retryPrint(c, stored, request))) throw reused();
  return new Response(saved.body, { status: saved.status, headers: { "Content-Type": "application/json" } });
};

// Keeps the answer and what the request was, or frees the key when the action must be able to run again.
const settle = async (
  { db, userId, key, request }: Claim,
  answer: Response,
  frees: boolean,
): Promise<void> => {
  if (frees) {
    await db.deleteFrom("idempotency").where("user_id", "=", userId).where("key", "=", key).execute();
    return;
  }
  await db
    .updateTable("idempotency")
    .set({ request, status: answer.status, body: await answer.clone().text() })
    .where("user_id", "=", userId)
    .where("key", "=", key)
    .execute();
};

const keyOf = (c: Context, { keyMax }: IdempotencyLimits): string => {
  const key = c.req.header(idempotencyKeyHeader);
  if (!key) throw new ApiError(400, guardCodes.idempotencyKeyMissing, "An action needs its Idempotency-Key.");
  if (key.length > keyMax || !/^[A-Za-z0-9-]+$/.test(key))
    throw new ApiError(
      400,
      guardCodes.idempotencyKeyInvalid,
      "The Idempotency-Key is not one this server takes.",
    );
  return key;
};

// A server failure, or a refusal the host says will be repeated as it is, must let the action run again.
const freesAfter = (c: Context, freesKey: (error: Error) => boolean): boolean =>
  c.res.status >= 500 || (c.error !== undefined && freesKey(c.error));

export const createIdempotency = <E extends Env>({
  dbOf,
  userIdOf,
  nowOf,
  freesKey = () => false,
  saysUnanswered,
  keptMs = defaultKeptMs,
  forgetBefore = async (c) => new Date(nowOf(c).getTime() - keptMs),
  limits = defaultIdempotencyLimits,
}: IdempotencyOptions<E>): MiddlewareHandler<E> => {
  // The ones this process is doing.
  const running = new Set<string>();
  const said = new Set(saysUnanswered);
  const isWaiting = (claim: Claim, address: string): boolean =>
    running.has(idOf(claim)) || !said.has(address);
  return createMiddleware<E>(async (c, next) => {
    if (isRead(c.req.method)) return next();
    const key = keyOf(c, limits);
    const address = addressOf(c);
    const first = await firstPrint(c, address);
    const claim = { db: dbOf(c), userId: userIdOf(c), key, request: first ?? address };
    const now = nowOf(c);
    if (!(await reserve(claim, now, await forgetBefore(c))))
      return replay(c, { ...claim, request: address }, isWaiting(claim, address));
    running.add(idOf(claim));
    try {
      await trimAnswers(claim, now, limits.keysPerUser);
      await next();
      const request = first ?? `${address} ${await bodyPrint(c)}`;
      await settle({ ...claim, request }, c.res, freesAfter(c, freesKey));
    } finally {
      running.delete(idOf(claim));
    }
  });
};

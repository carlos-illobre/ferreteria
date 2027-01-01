// Idempotency-Key (ADR-0028 §6, ADR-0054 §2): an action retried with the same key gets the first answer, without
// running again, for keptMs (24 h unless the host says otherwise). The key is reserved per user before running, so
// a retry that arrives while the first try still runs gets 409 instead of a second sale. A server failure frees the
// key for the next retry, and so does a refusal the host's freesKey names (one that did nothing and will be repeated
// as it is, RF-US-29). The key is bound to its method, its whole address (path and query) and its body (its size and
// SHA-256): the same key on another action, or on the same one with other data, is refused (422), never answered with
// another action's answer (S6 SRV-5). A JSON body is read first; a file, as the action reads it (raiseBodyLimit
// first), and a retry of a file is read up to the size of the first one. One left without an answer by a process that
// died is refused apart (releaseUnanswered). Runs after the host's session check: it needs who asks.
import type { Context, Env, MiddlewareHandler } from "hono";
import { createMiddleware } from "hono/factory";
import type { Kysely } from "kysely";
import { guardCodes, idempotencyKeyHeader } from "../shared/protocol";
import { ApiError } from "./apiError";
import { raiseBodyLimit, type RequestGuardEnv } from "./bodyLimit";
import { isRead } from "./isRead";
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

// What the request is: method and address, then its body's size and SHA-256 («unread» when the action never read it).
const addressOf = (c: Context): string => {
  const { pathname, search } = new URL(c.req.url);
  return `${c.req.method} ${pathname}${search}`;
};

const fingerprint = async (body: ArrayBuffer): Promise<string> => {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", body));
  return `${body.byteLength} ${Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
};

const bodyPrint = async (c: Context): Promise<string> => {
  try {
    return await fingerprint(await c.req.arrayBuffer());
  } catch {
    return "unread";
  }
};

// Read before the routes: the request gets its body back, as a new stream, so a route with a body cap of its own
// (hono/body-limit) still reads it, and its cap still counts it. The host's cap ran before this, so what is read here
// is never more than it allows.
const readAgainPrint = async (c: Context): Promise<string> => {
  const body = await c.req.arrayBuffer();
  c.req.raw = new Request(c.req.raw, { body });
  return fingerprint(body);
};

const isJson = (c: Context): boolean =>
  c.req.raw.body === null || String(c.req.header("Content-Type")).startsWith("application/json");

// A retry of a file is read only up to the size the first one had: a larger body is another request.
const retryPrint = async (c: Context, saved: string, address: string): Promise<string> => {
  const bytes = Number(saved.slice(address.length + 1).split(" ")[0]);
  // The host's context carries the body limit (RequestGuardEnv): bodyLimit set it before.
  if (!isJson(c) && Number.isSafeInteger(bytes))
    raiseBodyLimit(c as unknown as Context<RequestGuardEnv>, bytes);
  return `${address} ${await bodyPrint(c)}`;
};

// The ones this process is running.
type Running = Set<string>;
const idOf = ({ userId, key }: Claim): string => `${userId} ${key}`;

const unanswered = (isRunning: boolean): ApiError =>
  isRunning
    ? new ApiError(409, guardCodes.idempotencyInProgress, "The first try is still running.")
    : new ApiError(409, guardCodes.idempotencyUnanswered, "The first try ended without an answer.");

const replay = async (c: Context, claim: Claim, running: Running): Promise<Response> => {
  const { db, userId, key, request } = claim;
  const saved = await db
    .selectFrom("idempotency")
    .select(["request", "status", "body"])
    .where("user_id", "=", userId)
    .where("key", "=", key)
    .executeTakeFirstOrThrow();
  const stored = String(saved.request);
  if (!stored.startsWith(`${request} `) && stored !== request) throw reused();
  if (saved.status === null) throw unanswered(running.has(idOf(claim)));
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

// A JSON body is known before the action runs; a file, only once the action read it (null until then).
const firstPrint = async (c: Context, address: string): Promise<string | null> =>
  isJson(c) ? `${address} ${await readAgainPrint(c)}` : null;

// A server failure, or a refusal the host says will be repeated as it is, must let the action run again.
const freesAfter = (c: Context, freesKey: (error: Error) => boolean): boolean =>
  c.res.status >= 500 || (c.error !== undefined && freesKey(c.error));

export const createIdempotency = <E extends Env>({
  dbOf,
  userIdOf,
  nowOf,
  freesKey = () => false,
  keptMs = defaultKeptMs,
  forgetBefore = async (c) => new Date(nowOf(c).getTime() - keptMs),
  limits = defaultIdempotencyLimits,
}: IdempotencyOptions<E>): MiddlewareHandler<E> => {
  const running: Running = new Set();
  return createMiddleware<E>(async (c, next) => {
    if (isRead(c.req.method)) return next();
    const key = keyOf(c, limits);
    const address = addressOf(c);
    const first = await firstPrint(c, address);
    const claim = { db: dbOf(c), userId: userIdOf(c), key, request: first ?? address };
    const now = nowOf(c);
    if (!(await reserve(claim, now, await forgetBefore(c))))
      return replay(c, { ...claim, request: address }, running);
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

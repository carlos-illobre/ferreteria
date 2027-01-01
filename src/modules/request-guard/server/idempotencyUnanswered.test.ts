// An action left without an answer (ADR-0054 §8): the process died, or its answer could not be kept. Its retry hears that nobody is doing
// it any more, not that it waits; and the host frees at start the ones that may be done again, never the others.
import type { Hono } from "hono";
import type { Kysely } from "kysely";
import { expect, it } from "vitest";
import type { RequestGuardEnv } from "./bodyLimit";
import { guardTestDb, testHost } from "./guardFixtures";
import { createIdempotency } from "./idempotency";
import { releaseUnanswered } from "./releaseUnanswered";
import type { IdempotencyTables } from "./tables";

const now = new Date("2026-12-16T15:00:00.000Z");

// One process over the database: what it runs does not end until it is told.
const processOn = (db: Kysely<IdempotencyTables>): { app: Hono<RequestGuardEnv>; end: () => void } => {
  const ends: (() => void)[] = [];
  const app = testHost()
    .use(
      createIdempotency({
        dbOf: () => db,
        userIdOf: () => "u1",
        nowOf: () => now,
        saysUnanswered: ["POST /read"],
      }),
    )
    .post("/read", async (c) => {
      await new Promise<void>((resolve) => void ends.push(resolve));
      return c.json({ read: true });
    });
  return { app, end: () => ends.forEach((resolve) => resolve()) };
};
const post = (app: Hono<RequestGuardEnv>, path: string, key: string): Promise<Response> =>
  Promise.resolve(app.request(path, { method: "POST", headers: { "Idempotency-Key": key } }));
const pause = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 20));
const codeOf = async (response: Response): Promise<unknown> => [
  response.status,
  ((await response.json()) as { code: string }).code,
];

it("ADR-0054 §8: while it runs, its retry waits; once its process died, it hears that nobody does it", async () => {
  const db = await guardTestDb();
  const first = processOn(db);
  const reading = post(first.app, "/read", "k1");
  await pause();
  expect(await codeOf(await post(first.app, "/read", "k1"))).toEqual([409, "idempotency_in_progress"]);
  const next = processOn(db);
  expect(await codeOf(await post(next.app, "/read", "k1"))).toEqual([409, "idempotency_unanswered"]);
  first.end();
  expect((await reading).status).toBe(200);
  expect((await post(next.app, "/read", "k1")).status).toBe(200);
});

it("ADR-0054 §8: of an action not named it says what an old page knows: nobody can tell whether it was done", async () => {
  const db = await guardTestDb();
  const left = { user_id: "u1", key: "k1", request: "POST /charge", status: null, body: null };
  await db
    .insertInto("idempotency")
    .values({ ...left, created_at: now.toISOString() })
    .execute();
  const { app } = processOn(db);
  app.post("/charge", (c) => c.json({ sold: true }));
  expect(await codeOf(await post(app, "/charge", "k1"))).toEqual([409, "idempotency_in_progress"]);
});

it("ADR-0054 §8: freed at start, only the ones named and without an answer", async () => {
  const db = await guardTestDb();
  const common = { user_id: "u1", body: null, created_at: now.toISOString() };
  const rows = [
    { key: "left", request: "POST /read", status: null },
    { key: "done", request: "POST /read", status: 200 },
    { key: "sale", request: "POST /charge", status: null },
  ];
  await db
    .insertInto("idempotency")
    .values(rows.map((row) => ({ ...common, ...row })))
    .execute();
  await releaseUnanswered(db, ["POST /read"]);
  const kept = await db.selectFrom("idempotency").select("key").orderBy("key").execute();
  expect(kept.map(({ key }) => key)).toEqual(["done", "sale"]);
});

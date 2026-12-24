// RF-AU-11: a request the screens never make opens «suspiciousRequest» only with the codes the host lists, one per
// account and day that counts, with each route and code it refused once; any other refusal opens nothing. It never
// throws.
import { describe, expect, it } from "vitest";
import { anomalyTestDb, at, emptyDb, errorSetup, errorWatcher } from "./anomaliesFixtures";
import { listAnomalies } from "./listAnomalies";
import { recordRefusal } from "./recordRefusal";
import { createReportLimiter } from "./reportLimiter";
import type { AnomalyTables } from "./tables";
import type { Kysely } from "kysely";

// One limiter per database, as the host has one per process.
const limiters = new WeakMap<object, ReturnType<typeof createReportLimiter>>();
const refuse = (db: Kysely<AnomalyTables>, [userId, where, code]: string[], now = at("10:00")) => {
  const limiter = limiters.get(db) ?? createReportLimiter();
  limiters.set(db, limiter);
  const refusal = { userId: String(userId), where: String(where), code: String(code) };
  return recordRefusal(db, errorSetup(), { ...refusal, limiter, now });
};

const shown = async (db: Kysely<AnomalyTables>) =>
  (await listAnomalies(db, errorSetup(), errorWatcher())).map(({ kind, userId, day, occurrences, data }) => ({
    kind,
    userId,
    day,
    occurrences,
    data,
  }));

describe("recordRefusal", () => {
  it("RF-AU-11: one per account and day, counted, with each route and code once and how many times", async () => {
    const db = await anomalyTestDb();
    await refuse(db, ["u1", "POST /api/roles", "no_permission"]);
    await refuse(db, ["u1", "POST /api/roles", "no_permission"]);
    await refuse(db, ["u1", "POST /api/sell/charge", "invalid_body"]);
    await refuse(db, ["u2", "GET /api/users", "no_permission"]);
    await refuse(db, ["u1", "GET /api/users", "no_permission"], new Date("2026-12-23T09:00:00.000Z"));
    expect(await shown(db)).toEqual([
      {
        kind: "suspiciousRequest",
        userId: "u1",
        day: "2026-12-23",
        occurrences: 1,
        data: { requests: [{ where: "GET /api/users", code: "no_permission", times: 1 }] },
      },
      {
        kind: "suspiciousRequest",
        userId: "u2",
        day: "2026-12-22",
        occurrences: 1,
        data: { requests: [{ where: "GET /api/users", code: "no_permission", times: 1 }] },
      },
      {
        kind: "suspiciousRequest",
        userId: "u1",
        day: "2026-12-22",
        occurrences: 3,
        data: {
          requests: [
            { where: "POST /api/roles", code: "no_permission", times: 2 },
            { where: "POST /api/sell/charge", code: "invalid_body", times: 1 },
          ],
        },
      },
    ]);
  });

  it("RF-AU-11: a code the host did not list opens nothing", async () => {
    const db = await anomalyTestDb();
    for (const code of ["confirm_needed", "stale", "out_of_stock"])
      await refuse(db, ["u1", "POST /api/roles", code]);
    expect(await shown(db)).toEqual([]);
  });

  it("RF-AU-11: it keeps up to 20 different requests and keeps counting", async () => {
    const db = await anomalyTestDb();
    for (let index = 0; index < 25; index++) await refuse(db, ["u1", `GET /api/r${index}`, "no_permission"]);
    const [row] = await shown(db);
    expect(row?.occurrences).toBe(25);
    expect((row?.data as { requests: unknown[] }).requests).toHaveLength(20);
  });

  it("RF-AU-11: refusals that arrive together are all counted", async () => {
    const db = await anomalyTestDb();
    await Promise.all(
      ["a", "b", "a", "b"].map((name) => refuse(db, ["u1", `GET /api/${name}`, "no_permission"])),
    );
    const [row] = await shown(db);
    expect([row?.occurrences, row?.data]).toEqual([
      4,
      {
        requests: [
          { where: "GET /api/a", code: "no_permission", times: 2 },
          { where: "GET /api/b", code: "no_permission", times: 2 },
        ],
      },
    ]);
  });

  it("RF-AU-11: a flood stops being written past the limit an hour of the account, not of the others", async () => {
    const db = await anomalyTestDb();
    const probe = (userId: string, now = at("10:00")) =>
      refuse(db, [userId, "GET /api/users", "no_permission"], now);
    for (let index = 0; index < 40; index++) await probe("u1");
    await probe("u2");
    const counts = async () =>
      (await shown(db)).map(({ userId, occurrences }) => [userId, occurrences]).sort();
    expect(await counts()).toEqual([
      ["u1", 30],
      ["u2", 1],
    ]);
    await probe("u1", at("11:00"));
    expect(await counts()).toEqual([
      ["u1", 31],
      ["u2", 1],
    ]);
  });

  it("RF-AN-01: it never throws, also without the table", async () => {
    await expect(
      recordRefusal(emptyDb(), errorSetup(), {
        userId: "u1",
        where: "GET /",
        code: "no_permission",
        limiter: createReportLimiter(),
        now: at("10:00"),
      }),
    ).resolves.toBeUndefined();
  });
});

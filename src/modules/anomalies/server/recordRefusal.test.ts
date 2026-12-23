// RF-AU-11: a request the screens never make opens «suspiciousRequest» only with the codes the host lists, one per
// account and day that counts, with each route and code it refused once; any other refusal opens nothing. It never
// throws.
import { describe, expect, it } from "vitest";
import { anomalyTestDb, at, emptyDb, errorSetup, errorWatcher } from "./anomaliesFixtures";
import { listAnomalies } from "./listAnomalies";
import { recordRefusal } from "./recordRefusal";
import type { AnomalyTables } from "./tables";
import type { Kysely } from "kysely";

const refuse = (db: Kysely<AnomalyTables>, [userId, where, code]: string[], now = at("10:00")) =>
  recordRefusal(db, errorSetup(), { userId: String(userId), where: String(where), code: String(code), now });

const shown = async (db: Kysely<AnomalyTables>) =>
  (await listAnomalies(db, errorSetup(), errorWatcher())).map(({ kind, userId, day, occurrences, data }) => ({
    kind,
    userId,
    day,
    occurrences,
    data,
  }));

describe("recordRefusal", () => {
  it("RF-AU-11: one per account and day, counted, with each route and code once", async () => {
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
        data: { requests: [{ where: "GET /api/users", code: "no_permission" }] },
      },
      {
        kind: "suspiciousRequest",
        userId: "u2",
        day: "2026-12-22",
        occurrences: 1,
        data: { requests: [{ where: "GET /api/users", code: "no_permission" }] },
      },
      {
        kind: "suspiciousRequest",
        userId: "u1",
        day: "2026-12-22",
        occurrences: 3,
        data: {
          requests: [
            { where: "POST /api/roles", code: "no_permission" },
            { where: "POST /api/sell/charge", code: "invalid_body" },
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

  it("RF-AN-01: it never throws, also without the table", async () => {
    await expect(
      recordRefusal(emptyDb(), errorSetup(), {
        userId: "u1",
        where: "GET /",
        code: "no_permission",
        now: at("10:00"),
      }),
    ).resolves.toBeUndefined();
  });
});

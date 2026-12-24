// RF-AU-11: a request the screens never make opens «suspiciousRequest» only with the codes the host lists, one per
// account and day that counts, with each route and code it refused once; any other refusal opens nothing. It never
// throws.
import { describe, expect, it } from "vitest";
import { anomalyTestDb, at, emptyDb, errorSetup } from "./anomaliesFixtures";
import { recordRefusal } from "./recordRefusal";
import { refuse, shown } from "./refusalFixtures";
import { createReportLimiter } from "./reportLimiter";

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
        data: {
          requests: [{ where: "GET /api/users", code: "no_permission", times: 1 }],
          others: 0,
          isCapped: false,
        },
      },
      {
        kind: "suspiciousRequest",
        userId: "u2",
        day: "2026-12-22",
        occurrences: 1,
        data: {
          requests: [{ where: "GET /api/users", code: "no_permission", times: 1 }],
          others: 0,
          isCapped: false,
        },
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
          others: 0,
          isCapped: false,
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
        others: 0,
        isCapped: false,
      },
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

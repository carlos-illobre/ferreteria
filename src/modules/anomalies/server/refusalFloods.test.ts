// S5 SRV-2, RF-AU-11: filler never hides what matters: the limits an hour are per kind of request and per account, the
// first of each kind is always written, going past a limit is marked and what a permission refused has its place.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { anomalyTestDb, at } from "./anomaliesFixtures";
import { maxRequests } from "./recordRefusal";
import { refuse, shown } from "./refusalFixtures";
import type { AnomalyTables } from "./tables";

describe("floods of suspicious requests", () => {
  it("S5 SRV-2: with the list full, an action refused takes the place of what says less, which adds to the others", async () => {
    const db = await anomalyTestDb();
    const requests = Array.from({ length: maxRequests }, (_, index) => ({
      ...{ where: `GET /api/r${index}`, code: "no_permission", times: 1 },
    }));
    await refuse(db, ["u1", "GET /api/r0", "no_permission"]);
    await db
      .updateTable("anomaly")
      .set({ data: JSON.stringify({ requests }) })
      .execute();
    await refuse(db, ["u1", "POST /api/roles/give", "no_permission"]);
    const [row] = await shown(db);
    const data = row?.data as { requests: { where: string }[]; others: number };
    expect([data.requests.length, data.requests[0]?.where, data.others]).toEqual([
      maxRequests,
      "POST /api/roles/give",
      1,
    ]);
  });

  const summary = async (db: Kysely<AnomalyTables>, userId: string) => {
    const row = (await shown(db)).find((one) => one.userId === userId);
    const { requests, isCapped } = row?.data as {
      requests: { where: string; times: number }[];
      isCapped: boolean;
    };
    return [row?.occurrences, isCapped, requests.map(({ where, times }) => [where, times])];
  };

  it("S5 SRV-2: filler of one kind stops being written past its limit an hour, marked, and never hides another", async () => {
    const db = await anomalyTestDb();
    const fill = (now = at("10:00")) => refuse(db, ["u1", "POST /api/settings", "invalid_body"], now);
    for (let index = 0; index < 40; index++) await fill();
    await refuse(db, ["u1", "POST /api/roles/give", "no_permission"]);
    await refuse(db, ["u2", "GET /api/users", "no_permission"]);
    // 30 and the one that went past them.
    const filler = ["POST /api/settings", 31];
    expect(await summary(db, "u1")).toEqual([32, true, [["POST /api/roles/give", 1], filler]]);
    expect(await summary(db, "u2")).toEqual([1, false, [["GET /api/users", 1]]]);
    await fill(at("11:00"));
    expect((await summary(db, "u1"))[0]).toBe(33);
  });

  it("S5 SRV-2: past the account's limit an hour only the first of each kind is written, however many came", async () => {
    const db = await anomalyTestDb();
    for (let kind = 0; kind < 5; kind++)
      for (let index = 0; index < 25; index++) await refuse(db, ["u1", `GET /api/r${kind}`, "no_permission"]);
    // 100 and the one that went past them.
    expect((await summary(db, "u1")).slice(0, 2)).toEqual([101, true]);
    for (let index = 0; index < 3; index++) await refuse(db, ["u1", "POST /api/roles/give", "no_permission"]);
    const [occurrences, , requests] = await summary(db, "u1");
    expect([occurrences, (requests as unknown[])[0]]).toEqual([102, ["POST /api/roles/give", 1]]);
  });
});

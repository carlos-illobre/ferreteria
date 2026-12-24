// RF-AN-10 (ADR-0052 §3): old reviewed anomalies are deleted only of the kinds that say so, counted from the review.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { anomalyTestDb, errorSetup, testSetup } from "./anomaliesFixtures";
import { pruneReviewed } from "./pruneReviewed";
import type { AnomalyTables } from "./tables";

const before = "2026-01-01T00:00:00.000Z";
const old = "2025-06-01T10:00:00.000Z";

interface Stamp {
  type?: string;
  reviewed?: string;
  closed?: string;
}

const add = (
  db: Kysely<AnomalyTables>,
  id: string,
  { type = "serverError", reviewed, closed }: Stamp,
): Promise<unknown> =>
  db
    .insertInto("anomaly")
    .values({
      ...{ id, type, key: id, open_key: null, subject: "x", data: null, origin_id: null, user_id: null },
      ...{ created_at: "2020-01-01T00:00:00.000Z", day: "2020-01-01", last_at: null, occurrences: 1 },
      ...{ closed_at: closed ?? null, reviewed_at: reviewed ?? null },
      ...{ reviewed_by: null, review_comment: null },
    })
    .execute();

const left = async (db: Kysely<AnomalyTables>): Promise<string[]> =>
  (await db.selectFrom("anomaly").select("id").orderBy("id").execute()).map(({ id }) => id);

describe("pruneReviewed", () => {
  it("RF-AN-10: only what was reviewed before the cut goes; never an open one, however old, nor one closed by itself", async () => {
    const db = await anomalyTestDb();
    await add(db, "closed", { closed: old });
    await add(db, "just", { reviewed: before });
    await add(db, "old", { reviewed: old });
    await add(db, "oldScreen", { type: "screenError", reviewed: old });
    await add(db, "open", {});
    expect(await pruneReviewed(db, errorSetup(), { before, max: 10 })).toBe(2);
    expect(await left(db)).toEqual(["closed", "just", "open"]);
  });

  it("RF-AN-10: every other kind stays, declared or not", async () => {
    const db = await anomalyTestDb();
    const kept = ["lateReturn", "reportFlood", "suspiciousRequest", "syncFailed", "unknown"];
    for (const type of kept) await add(db, type, { type, reviewed: old });
    expect(await pruneReviewed(db, errorSetup(), { before, max: 10 })).toBe(0);
    expect(await left(db)).toEqual(kept);
  });

  it("RF-AN-10: at most max at once, the first reviewed first; a host without such kinds deletes nothing", async () => {
    const db = await anomalyTestDb();
    await add(db, "a", { reviewed: "2025-03-01T00:00:00.000Z" });
    await add(db, "b", { reviewed: "2025-01-01T00:00:00.000Z" });
    await add(db, "c", { reviewed: "2025-02-01T00:00:00.000Z" });
    expect(await pruneReviewed(db, testSetup(), { before, max: 2 })).toBe(0);
    expect(await pruneReviewed(db, errorSetup(), { before, max: 2 })).toBe(2);
    expect(await left(db)).toEqual(["a"]);
  });
});

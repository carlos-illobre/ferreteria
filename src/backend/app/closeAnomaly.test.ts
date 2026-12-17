// CU-03: anomalies that close by themselves when their case goes away.
import { describe, expect, it } from "vitest";
import { closeAnomaly } from "./closeAnomaly";
import { openAnomaly } from "./openAnomaly";
import { testApp } from "./testApp";

const opened = new Date("2026-12-16T15:00:00.000Z");
const closed = new Date("2026-12-17T15:00:00.000Z");
const later = new Date("2026-12-18T15:00:00.000Z");
const sheet = { type: "sheetWithoutParser", key: "sheet-1" } as const;

const open = async (db: Awaited<ReturnType<typeof testApp>>["db"]): Promise<void> =>
  openAnomaly(db, {
    ...{ ...sheet, subject: "lista.xlsx", data: { sheetId: "sheet-1", sheets: [] } },
    ...{ originId: null, userId: null, now: opened },
  });
const closedAt = async (db: Awaited<ReturnType<typeof testApp>>["db"]): Promise<(string | null)[]> =>
  (await db.selectFrom("anomaly").select("closed_at").execute()).map((row) => row.closed_at);

describe("closeAnomaly", () => {
  it("CU-03: a pending sheet imported closes its anomaly", async () => {
    const { db } = await testApp();
    await open(db);
    await closeAnomaly(db, { ...sheet, now: closed });
    expect(await closedAt(db)).toEqual(["2026-12-17T15:00:00.000Z"]);
  });

  it("CU-03: closing it again keeps when it closed", async () => {
    const { db } = await testApp();
    await open(db);
    await closeAnomaly(db, { ...sheet, now: closed });
    await closeAnomaly(db, { ...sheet, now: later });
    expect(await closedAt(db)).toEqual(["2026-12-17T15:00:00.000Z"]);
  });

  it("CU-03: only the anomaly of that type and key closes", async () => {
    const { db } = await testApp();
    await open(db);
    await closeAnomaly(db, { type: "sheetTwoParsers", key: "sheet-1", now: closed });
    await closeAnomaly(db, { ...sheet, key: "sheet-2", now: closed });
    expect(await closedAt(db)).toEqual([null]);
  });

  it("CU-03: once closed, the same case found again does not reopen it (one per key)", async () => {
    const { db } = await testApp();
    await open(db);
    await closeAnomaly(db, { ...sheet, now: closed });
    await open(db);
    expect(await closedAt(db)).toEqual(["2026-12-17T15:00:00.000Z"]);
  });
});

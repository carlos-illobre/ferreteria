// Opening and closing anomalies (ADR-0052 §3, RF-AN-01, RF-AN-06): once per key, or counted while open; reviewed or
// closed, a counted one opens again; it never fails the operation that found it.
import { describe, expect, it } from "vitest";
import {
  anomalyTestDb,
  at,
  lateReturn,
  openLate,
  openSync,
  syncFailed,
  testSetup,
  viewer,
} from "./anomaliesFixtures";
import { closeAnomaly } from "./closeAnomaly";
import { listAnomalies } from "./listAnomalies";
import { markReviewed } from "./markReviewed";
import { openAnomaly } from "./openAnomaly";
import type { AnomalyTables } from "./tables";
import type { Kysely } from "kysely";

const everyone = viewer("u9", ["loans.view", "loans.resolve", "ops.errors", "ops.review"]);
const shown = async (db: Kysely<AnomalyTables>) =>
  (await listAnomalies(db, testSetup(), everyone)).map(
    ({ kind, subject, occurrences, lastAt, closedAt }) => ({
      kind,
      subject,
      occurrences,
      lastAt,
      isClosed: closedAt !== null,
    }),
  );

describe("openAnomaly", () => {
  it("CU-03: a once kind opens one per key; finding it again changes nothing", async () => {
    const db = await anomalyTestDb();
    await openLate(db, "Dune", "10:00");
    await openLate(db, "Dune", "11:00");
    await openLate(db, "Emma", "12:00");
    expect(await shown(db)).toEqual([
      {
        kind: "lateReturn",
        subject: "Emma",
        occurrences: 1,
        lastAt: at("12:00").toISOString(),
        isClosed: false,
      },
      {
        kind: "lateReturn",
        subject: "Dune",
        occurrences: 1,
        lastAt: at("10:00").toISOString(),
        isClosed: false,
      },
    ]);
  });

  it("RF-AN-06: a count kind adds each time to the open one, with the last time and its details", async () => {
    const db = await anomalyTestDb();
    await openSync(db, "10:00");
    await openSync(db, "10:30");
    await openSync(db, "11:05");
    await openSync(db, "11:10", "chat");
    expect(await shown(db)).toEqual([
      {
        kind: "syncFailed",
        subject: "chat",
        occurrences: 1,
        lastAt: at("11:10").toISOString(),
        isClosed: false,
      },
      {
        kind: "syncFailed",
        subject: "mail",
        occurrences: 3,
        lastAt: at("11:05").toISOString(),
        isClosed: false,
      },
    ]);
  });

  it("RF-AN-06: once reviewed, the next time opens another; the reviewed one keeps its count", async () => {
    const db = await anomalyTestDb();
    await openSync(db, "10:00");
    await openSync(db, "10:30");
    const [first] = await listAnomalies(db, testSetup(), everyone);
    await db.transaction().execute((trx) =>
      markReviewed(trx, testSetup(), {
        id: first?.id ?? "",
        comment: "Restarted",
        viewer: everyone,
        now: at("11:00"),
      }),
    );
    await openSync(db, "12:00");
    const rows = await listAnomalies(db, testSetup(), everyone);
    expect(rows.map(({ occurrences, reviewComment }) => ({ occurrences, reviewComment }))).toEqual([
      { occurrences: 1, reviewComment: null },
      { occurrences: 2, reviewComment: "Restarted" },
    ]);
  });

  it("RF-AN-01: opening it again inside the operation's transaction never fails it", async () => {
    const db = await anomalyTestDb();
    await openLate(db, "Dune");
    await openSync(db);
    const done = await db.transaction().execute(async (trx) => {
      await openLate(trx, "Dune");
      await openSync(trx, "10:10");
      await openSync(trx, "10:20");
      return "saved";
    });
    expect(done).toBe("saved");
    expect((await shown(db)).map(({ occurrences }) => occurrences)).toEqual([3, 1]);
  });

  it("ADR-0052 §3: its data is stored as the kind declares it, with who and what it is about", async () => {
    const db = await anomalyTestDb();
    await openAnomaly(db, testSetup(), {
      kind: lateReturn,
      key: "loan-7",
      data: { book: "Dune", days: 4 },
      subject: "Dune",
      originId: "loan-7",
      userId: "u1",
      now: at("09:15"),
    });
    const [row] = await listAnomalies(db, testSetup(), everyone);
    expect(row).toMatchObject({
      data: { book: "Dune", days: 4 },
      originId: "loan-7",
      userId: "u1",
      createdAt: at("09:15").toISOString(),
      day: "2026-12-22",
      reviewedAt: null,
      reviewedBy: null,
    });
  });
});

describe("closeAnomaly", () => {
  it("CU-03: what closes by itself closes the open one of that key, once; a count kind then opens another", async () => {
    const db = await anomalyTestDb();
    await openLate(db, "Dune");
    await openSync(db, "10:00");
    await closeAnomaly(db, { kind: lateReturn, key: "Dune", now: at("11:00") });
    await closeAnomaly(db, { kind: syncFailed, key: "mail", now: at("11:00") });
    await closeAnomaly(db, { kind: syncFailed, key: "mail", now: at("11:30") });
    await closeAnomaly(db, { kind: lateReturn, key: "Emma", now: at("11:30") });
    await openSync(db, "12:00");
    const rows = await listAnomalies(db, testSetup(), everyone);
    expect(rows.map(({ kind, closedAt }) => [kind, closedAt])).toEqual([
      ["syncFailed", null],
      ["syncFailed", at("11:00").toISOString()],
      ["lateReturn", at("11:00").toISOString()],
    ]);
  });
});

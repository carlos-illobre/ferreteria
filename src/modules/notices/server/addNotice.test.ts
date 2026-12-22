// Leaving a notice (ADR-0056 §2, §3 and §7): one row with the host's id, the parameters as JSON and when, written in
// the transaction it gets, so it goes or rolls back with the operation that leaves it.
import { describe, expect, it } from "vitest";
import { addNotice } from "./addNotice";
import { listNotices } from "./listNotices";
import { noticesTestDb, testSetup, viewer } from "./noticesFixtures";

const now = new Date("2026-12-22T12:00:00.000Z");

describe("addNotice", () => {
  it("ADR-0056 §2: stores the kind, its parameters as JSON, the host's id and when", async () => {
    const db = await noticesTestDb();
    await addNotice(db, testSetup(), { kind: "backupDone", params: { files: 3 }, now });
    expect(await db.selectFrom("permission_notice").selectAll().execute()).toEqual([
      { id: "n001", kind: "backupDone", params: '{"files":3}', created_at: "2026-12-22T12:00:00.000Z" },
    ]);
  });

  it.each([
    ["commits", false, ["The backup copied 3 files."]],
    ["rolls back", true, []],
  ])("ADR-0056 §3: left inside an operation that %s, it goes with it", async (_, fails, texts) => {
    const db = await noticesTestDb();
    const setup = testSetup();
    const operation = db.transaction().execute(async (trx) => {
      await addNotice(trx, setup, { kind: "backupDone", params: { files: 3 }, now });
      if (fails) throw new Error("The operation failed.");
    });
    await (fails ? expect(operation).rejects.toThrow("The operation failed.") : operation);
    const shown = await listNotices(db, setup, { viewer: viewer("backups.manage"), now, days: 7 });
    expect(shown.map(({ text }) => text)).toEqual(texts);
  });
});

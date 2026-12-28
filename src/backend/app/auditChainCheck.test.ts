// S4 SRV-5 (RF-AU-13, ADR-0050 §6): the end of the chain a copy kept, against the database, also at the cut the app's
// deletion left and before it.
import { describe, expect, it } from "vitest";
import { pruneEntries } from "@modules/audit/server/pruneEntries";
import { sealEntry } from "@modules/audit/server/sealEntry";
import { endBreak } from "./auditChainCheck";
import { seededApp } from "./seededApp";
import type { TestApp } from "./testApp";

const days = ["2026-01-01", "2026-01-02", "2026-01-03"];

const recordApp = async (): Promise<TestApp> => {
  const app = await seededApp();
  for (const [n, day] of days.entries()) {
    const row = {
      id: `e${n}`,
      at: `${day}T12:00:00.000Z`,
      user_id: app.userId,
      session_ref: null,
      device: null,
      ip: null,
    };
    const what = {
      route: "POST /api/sell/charge",
      type: "sell.charged",
      type_group: "Vender",
      device_at: null,
    };
    await sealEntry(app.db, {
      row: { ...row, ...what, reasons: "[]", outcome: "done", outcome_code: null, summary: null },
      changes: [],
      targets: [],
    });
  }
  return app;
};

const createdAt = "2026-02-01T00:00:00.000Z";

describe("an end a copy kept", () => {
  it("S4 SRV-5: at the cut, the cut's hash must be the end's; before the cut it says nothing", async () => {
    const app = await recordApp();
    const second = await app.db
      .selectFrom("audit_entry")
      .select(["seq", "hash"])
      .where("id", "=", "e1")
      .executeTakeFirstOrThrow();
    await pruneEntries(app.db, {
      before: "2026-01-03T00:00:00.000Z",
      now: "2126-01-01T00:00:00.000Z",
      max: 1000,
    });
    expect(await endBreak(app.db, { ...second, createdAt })).toBeNull();
    expect(await endBreak(app.db, { seq: 2, hash: "0".repeat(64), createdAt })).toEqual({
      seq: 3,
      id: null,
      at: null,
    });
    expect(await endBreak(app.db, { seq: 1, hash: "0".repeat(64), createdAt })).toBeNull();
  });
});

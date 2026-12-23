// What the cash register leaves in the audit (RF-AU-05, RF-AU-10; ADR-0050 §1, §1.2 and §3): opening, closing with
// what was counted and reopening, each with its before and after and the day's register as target.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import type { AuditEntryDetail } from "@modules/audit/shared/types";
import { testSales, type SalesApp } from "./salesFixtures";

const DAY = "2026-12-16";

const lastEntry = async (app: SalesApp): Promise<AuditEntryDetail> =>
  (await entriesOf(app.db)).at(-1) as AuditEntryDetail;

describe("the audit of the cash register", () => {
  const register = { kind: "cashRegister", id: DAY, name: "Caja del 16/12" };
  const counted = { day: DAY, counted: [{ paymentMethod: "cash", amount: 25_000 }] };

  it("RF-AU-05: opening it, with its change and who opened it", async () => {
    const app = await testSales();
    await app.post("open", { day: DAY, time: "08:30", change: 25_000 });
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({
      type: "sales.cashOpened",
      changes: [
        {
          table: "cash_register",
          key: { day: DAY },
          kind: "insert",
          fields: { change_cents: [null, 2_500_000], opened_by: [null, app.userId] },
        },
      ],
      targets: [register],
    });
    expect(phraseOf(entry)).toBe("Abrió la caja del 16/12");
  });

  it("RF-AU-10: opening it twice is kept as not done", async () => {
    const app = await testSales();
    await app.post("open", { day: DAY, time: "08:30", change: 1 });
    await app.post("open", { day: DAY, time: "09:00", change: 1 });
    const entry = await lastEntry(app);
    expect(entry).toMatchObject({ outcome: "rejected", outcomeCode: "cash_already_open", changes: [] });
    expect(phraseOf(entry)).toBe("Abrió la caja");
  });

  it("RF-AU-05: closing it keeps what was counted; reopening it takes the counts away", async () => {
    const app = await testSales();
    await app.post("open", { day: DAY, time: "08:30", change: 25_000 });
    await app.post("close", counted);
    const closed = await lastEntry(app);
    expect(closed).toMatchObject({ type: "sales.cashClosed", targets: [register] });
    expect(closed.changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ table: "cash_register", kind: "update" }),
        expect.objectContaining({
          table: "cash_count",
          key: { day: DAY, payment_method: "cash" },
          kind: "insert",
          fields: expect.objectContaining({ counted_cents: [null, 2_500_000] }),
        }),
      ]),
    );
    expect(phraseOf(closed)).toBe("Cerró la caja del 16/12");
    await app.post("reopen", { day: DAY });
    const reopened = await lastEntry(app);
    expect(reopened).toMatchObject({ type: "sales.cashReopened", targets: [register] });
    expect(reopened.changes.map(({ table, kind }) => [table, kind])).toEqual(
      expect.arrayContaining([
        ["cash_register", "update"],
        ["cash_count", "delete"],
      ]),
    );
    expect(phraseOf(reopened)).toBe("Volvió a abrir la caja del 16/12");
  });
});

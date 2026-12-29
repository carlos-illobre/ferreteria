// RF-SC-19, RF-AU-05: what a sale that arrived later leaves in Actividad.
import { describe, expect, it } from "vitest";
import { entriesOf, phraseOf } from "@backend/app/auditLogFixtures";
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import { wrenchSale, setUp, doneAt, sendSale } from "./offlineSaleFixtures";

describe("Actividad (RF-SC-19)", () => {
  it.each([
    [true, "sell.chargedOffline", /^Cobró sin internet la venta de \$ /],
    [false, "sell.charged", /^Cobró la venta de \$ /],
  ])("isOffline %s: who, when it was done and when it arrived", async (isOffline, type, phrase) => {
    const { app, device } = await setUp();
    app.setNow("2026-12-16T18:00:00.000Z");
    const time = "2026-12-16T16:30:00.000Z";
    await device.send(device.seal({ data: { ...wrenchSale, isOffline }, doneAt: doneAt(time) }));
    const [entry] = await entriesOf(app.db);
    expect(entry).toMatchObject({
      ...{ type, at: "2026-12-16T18:00:00.000Z", counts: { products: 1 } },
      where: { deviceAt: time, route: "POST /api/offline/send" },
    });
    expect(phraseOf(entry as AuditEntrySummary)).toMatch(phrase);
    expect(phraseOf({ ...(entry as AuditEntrySummary), targets: [] })).toMatch(/^Cobró una venta/);
  });

  it("what is kept for review is told too", async () => {
    const { app, device } = await setUp();
    await sendSale(device, { lines: [] });
    const [entry] = await entriesOf(app.db);
    expect(phraseOf(entry as AuditEntrySummary)).toBe("Dejó para revisar una venta hecha sin internet");
  });
});

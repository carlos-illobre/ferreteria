// CU-25: a sale made without internet, sent to the real server when it is back (RF-SC-13, RF-SC-15, RF-SC-18; ADR-0060 §5).
import { describe, expect, it, vi } from "vitest";
import { events } from "@backend/app/events";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { operationId } from "@backend/app/offlineDeviceFixtures";
import { ids } from "./sellFixtures";
import { wrenchSale, setUp, doneAt, sold, anomalies, stockOf, sendSale } from "./offlineSaleFixtures";

describe("a sale that arrives later", () => {
  it("RF-SC-15, RF-SC-18: stays on its day and at its time, at the price charged; its stock too", async () => {
    const { app, device } = await setUp();
    app.setNow("2026-12-16T18:00:00.000Z");
    const time = "2026-12-16T16:30:00.000Z";
    const answer = await device.send(device.seal({ data: wrenchSale, doneAt: doneAt(time) }));
    expect(answer).toEqual({
      result: "recorded",
      answer: { saleId: operationId, total: 18_000, doneAt: time },
    });
    expect(await sold(app)).toEqual([
      expect.objectContaining({
        ...{ id: operationId, sold_at: time, day: "2026-12-16", created_at: "2026-12-16T18:00:00.000Z" },
        ...{ total_cents: 1_800_000, surcharge_e2: 0, is_paper: 0 },
      }),
    ]);
    const moved = await app.db
      .selectFrom("stock_movement")
      .select(["kind", "created_at"])
      .where("origin_id", "=", operationId)
      .execute();
    expect(moved).toEqual([{ kind: "sale", created_at: time }]);
    expect(await anomalies(app)).toEqual([]);
  });

  it("RF-SC-13: sent again, also with another Idempotency-Key, it is one sale", async () => {
    const { app, device } = await setUp();
    const entry = device.seal({ data: wrenchSale });
    const first = await device.send(entry);
    expect(await device.send(entry)).toEqual(first);
    expect(await sold(app)).toHaveLength(1);
    expect(await stockOf(app, ids.wrench)).toBe(2000);
    expect(await entriesOf(app.db)).toHaveLength(1);
  });

  it("RF-SC-15, RF-PR-13: a price that changed meanwhile is recorded as charged, with its anomaly", async () => {
    const { app, device } = await setUp();
    await app.db
      .updateTable("product")
      .set({ list_price_e4: 99_850_000 })
      .where("id", "=", ids.wrench)
      .execute();
    expect((await sendSale(device)).result).toBe("recorded");
    expect((await sold(app))[0]?.total_cents).toBe(1_800_000);
    expect((await anomalies(app)).map(({ type }) => type)).toEqual(["priceChangedAtCharge"]);
  });

  // 17 097,48 at 5 % is 17 952,35; at today's 10 %, 18 807,23 → 19 000.
  it.each([
    [{ surcharge: 5 }, { charged: 18_000, expected: 19_000, isExplained: true }],
    [
      { surcharge: 11, total: 19_000 },
      { charged: 19_000, expected: 19_000, isExplained: true },
    ],
    [
      { surcharge: 10, total: 1000 },
      { charged: 1000, expected: 19_000, isExplained: false },
    ],
    [
      { surcharge: -100, total: 0 },
      { charged: 0, expected: 19_000, isExplained: false },
    ],
    [
      { surcharge: 5, total: 25_000 },
      { charged: 25_000, expected: 19_000, isExplained: false },
    ],
  ])("RF-SC-15: %j is not today's: what was charged, and an anomaly", async (change, data) => {
    const { app, device } = await setUp();
    await app.db
      .insertInto("param")
      .values({ id: "pay4", value_e4: 100_000, updated_at: "2026-12-16T12:00:00.000Z" })
      .execute();
    await sendSale(device, { paymentMethod: "credit", ...change });
    expect(await sold(app)).toMatchObject([{ total_cents: data.charged * 100 }]);
    const surcharges = { surcharge: change.surcharge, surchargeToday: 10 };
    // One of $ 0 also has its own of always (RF-AN-03).
    const totals = (await anomalies(app)).filter(({ type }) => type !== "belowCost");
    expect(totals).toMatchObject([{ type: "offlineTotal", data: { ...data, ...surcharges } }]);
  });

  it("SC3-4: only what is recorded tells every screen that the products changed and something was sold", async () => {
    const { device } = await setUp();
    const told = vi.spyOn(events, "sendAll");
    const entry = device.seal({ data: wrenchSale });
    await device.send(entry);
    expect(told.mock.calls.map(([name]) => name)).toEqual(["catalogChanged", "saleRecorded"]);
    await device.send(entry);
    await sendSale(device, { lines: [] });
    expect(told).toHaveBeenCalledTimes(2);
    told.mockRestore();
  });

  it("«Deshacer»: what was undone takes its place and leaves nothing, nor in Actividad", async () => {
    const { app, device } = await setUp();
    expect(await device.send(device.seal({ kind: "undone", data: null }))).toEqual({
      result: "recorded",
      answer: null,
    });
    expect(await sold(app)).toEqual([]);
    expect(await entriesOf(app.db)).toEqual([]);
  });
});

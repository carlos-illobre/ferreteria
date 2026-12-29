// CU-25: a sale made without internet, sent to the real server when it is back (RF-SC-13, RF-SC-15, RF-SC-18; ADR-0060 §5).
import { describe, expect, it } from "vitest";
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

  it("RF-SC-15: a surcharge that changed meanwhile: what was charged, and an anomaly", async () => {
    const { app, device } = await setUp();
    await sendSale(device, { paymentMethod: "credit", surcharge: 5 });
    expect(await sold(app)).toEqual([expect.objectContaining({ total_cents: 1_800_000, surcharge_e2: 500 })]);
    expect(await anomalies(app)).toEqual([
      expect.objectContaining({ type: "offlineTotal", data: { charged: 18_000, expected: 19_000 } }),
    ]);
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

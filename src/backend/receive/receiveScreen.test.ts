// The screen Recepción against the real server (CU-13, RF-CO-07, RF-GE-08; ADR-0028).
import { describe, expect, it } from "vitest";
import { receiveApp, receiveIds } from "./receiveFixtures";

const order = (
  number: number,
  status: "draft" | "sent" | "partial" | "received",
  sentDay: string | null,
) => ({
  ...{ id: `order-${number}`, number, supplier_id: receiveIds.supplier, status, discount_e2: 0 },
  ...{ created_at: "2026-12-01T12:00:00.000Z", created_day: "2026-12-01", sent_day: sentDay },
});

describe("GET /api/receive/receive", () => {
  it("CU-13 RF-CO-07: the suppliers, the open order of each, today and the month's AI spending", async () => {
    const app = await receiveApp();
    expect(await app.screen()).toEqual({
      suppliers: ["3GE", "ERPA", "IXNOVA", "Proveedor de prueba"],
      openOrders: { "Proveedor de prueba": { id: "P-0038", status: "sent" } },
      today: "2026-12-16",
      spend: "ok",
    });
  });

  it("RF-CO-07: of two awaited orders, the oldest sent; a partly received one is still open, a draft is not", async () => {
    const app = await receiveApp();
    await app.db.deleteFrom("purchase_order_line").execute();
    await app.db.deleteFrom("purchase_order").execute();
    await app.db
      .insertInto("purchase_order")
      .values([order(50, "sent", "2026-12-10"), order(51, "partial", "2026-12-05"), order(52, "draft", null)])
      .execute();
    expect((await app.screen()).openOrders).toEqual({
      "Proveedor de prueba": { id: "P-0051", status: "partial" },
    });
    await app.db.updateTable("purchase_order").set({ status: "received" }).execute();
    expect((await app.screen()).openOrders).toEqual({});
  });
});

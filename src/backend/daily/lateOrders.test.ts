// The daily task of late orders (ADR-0037, CU-12, RF-CO-06): each sent order past its expected day by the days of
// Administración opens its anomaly, once.
import { describe, expect, it } from "vitest";
import { seededApp, seededAt } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";
import type { OrderStatus } from "@shared/orders/types";
import { shownAnomalies } from "@backend/app/shownAnomalies";
import { dailyTask } from "./lateOrders";

const withOrder = async (status: OrderStatus, expectedDay: string): Promise<TestApp> => {
  const app = await seededApp();
  await app.db
    .insertInto("purchase_order")
    .values({
      id: "order-1",
      number: 41,
      supplier_id: commonIds.suppliers.threeGe,
      status,
      discount_e2: 0,
      created_at: seededAt,
      created_day: "2026-12-05",
      sent_day: "2026-12-05",
      expected_day: expectedDay,
      received_day: null,
      cancelled_day: null,
      sent_total_cents: 100,
      sent_line_count: 1,
    })
    .execute();
  return app;
};
const runOn = (app: TestApp, instant: string): Promise<void> =>
  dailyTask({ db: app.db, filesDir: app.filesDir, clock: () => new Date(instant) });
const anomalies = ({ db }: TestApp) =>
  db.selectFrom("anomaly").select(["type", "subject", "data", "origin_id", "user_id", "day"]).execute();

describe("late orders", () => {
  it("RF-CO-06: two days after the expected one it opens «Pedido atrasado», once", async () => {
    const app = await withOrder("sent", "2026-12-14");
    await runOn(app, seededAt);
    await runOn(app, "2026-12-17T15:00:00.000Z");
    expect(await anomalies(app)).toEqual([
      {
        type: "lateOrder",
        subject: "P-0041",
        data: JSON.stringify({ supplier: "3GE", expectedOn: "2026-12-14" }),
        origin_id: "order-1",
        user_id: null,
        day: "2026-12-16",
      },
    ]);
    // RF-AN-01: as Anomalías shows it.
    expect((await shownAnomalies(app))[0]).toMatchObject({
      what: "P-0041 · 3GE · se esperaba el 14/12",
      who: "Ferrebress",
      origin: "/order/order-1",
    });
  });

  it("RF-CO-06: within the days set in Administración, nothing opens", async () => {
    const app = await withOrder("sent", "2026-12-14");
    await app.db.insertInto("param").values({ id: "late", value_e4: 30_000, updated_at: seededAt }).execute();
    await runOn(app, seededAt);
    expect(await anomalies(app)).toEqual([]);
  });

  it.each<OrderStatus>(["partial", "received", "cancelled", "draft"])(
    "RF-CO-06: an order %s is not late",
    async (status) => {
      const app = await withOrder(status, "2026-12-01");
      await runOn(app, seededAt);
      expect(await anomalies(app)).toEqual([]);
    },
  );
});

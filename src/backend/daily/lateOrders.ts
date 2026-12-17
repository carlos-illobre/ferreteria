// ADR-0037, CU-12, RF-CO-06: every day, each sent order past its expected day by the days of Administración opens
// its «Pedido atrasado» anomaly, once per order; receiving or cancelling it closes it.
import { businessDay } from "@backend/app/businessDay";
import { openAnomaly } from "@backend/app/openAnomaly";
import { readParams } from "@backend/app/readParams";
import { isOrderLate } from "@shared/orders/isOrderLate";
import { orderCode } from "@shared/orders/orderCode";
import type { DailyTask } from "./runDailyTasks";

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = clock();
  const today = businessDay(now);
  const lateDays = (await readParams(db)).late / 10_000;
  const sent = await db
    .selectFrom("purchase_order")
    .innerJoin("supplier", "supplier.id", "purchase_order.supplier_id")
    .select(["purchase_order.id", "number", "expected_day as expectedOn", "supplier.name as supplier"])
    .where("status", "=", "sent")
    // Without an expected day it is never late.
    .where("expected_day", "is not", null)
    .$narrowType<{ expectedOn: string }>()
    .execute();
  const late = sent.filter((order) => isOrderLate({ status: "sent", ...order }, today, lateDays));
  for (const { id, number, expectedOn, supplier } of late)
    await openAnomaly(db, {
      type: "lateOrder",
      key: id,
      subject: orderCode(number),
      data: { supplier, expectedOn },
      originId: id,
      userId: null,
      now,
    });
};

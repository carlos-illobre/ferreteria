// POST /api/sales/void (CU-10, RF-VE-08; ADR-0022 §5): the whole sale is voided with its reason. What the
// customer still had goes back to the stock (CU-08), in one transaction; the void stays in the audit and in Ventas del
// día, not in Anomalías (ADR-0052 §2). Every device hears that the products changed (ADR-0029 §3). Voiding one
// already voided answers 409. What was paid of a purchase on account is given back.
import type { Context } from "hono";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { catalogVersion } from "@backend/app/catalogVersion";
import { events } from "@backend/app/events";
import { moveStock } from "@backend/app/moveStock";
import { givenBack } from "@shared/sales/givenBack";
import type { DaySale, VoidSale } from "@shared/sales/types";
import { accountPaid } from "./accountPaid";
import { giveMoneyBack } from "./giveMoneyBack";
import { lockCustomerOf } from "./lockCustomerOf";
import { listedSale, saleLines, saleNotFound } from "./saleLines";

export const voidSale = async (
  c: Context<AppEnv>,
  { saleId, reason, moneyBack }: VoidSale,
): Promise<DaySale> => {
  const { db } = c.var;
  const now = c.var.clock();
  const { userId } = c.var.session;
  const { day, products } = await db.transaction().execute(async (trx) => {
    await lockCustomerOf(trx, saleId);
    // A change of state, conditioned on the state it comes from (ADR-0022 §5).
    const voided = await trx
      .updateTable("sale")
      .set({ voided_at: now.toISOString(), void_reason: reason })
      .where("id", "=", saleId)
      .where("voided_at", "is", null)
      .returning(["day"])
      .executeTakeFirst();
    if (!voided) {
      const sale = await trx.selectFrom("sale").select("id").where("id", "=", saleId).executeTakeFirst();
      throw sale ? new ApiError(409, "sale_voided", "The sale was already voided.") : saleNotFound();
    }
    const back = (await saleLines(trx, saleId)).filter((line) => line.leftMilli > 0);
    for (const line of back)
      await moveStock(trx, {
        ...{ kind: "return", productId: line.productId, quantityMilli: line.leftMilli },
        ...{ originId: saleId, userId, now },
      });
    const money = givenBack(await accountPaid(trx, saleId), []);
    await giveMoneyBack(trx, money, { saleId, told: moneyBack, now });
    return { day: voided.day, products: back.length };
  });
  // What the customer still had went back to the stock (RF-AU-05: what the system changed, as a count).
  auditSummary({ counts: { products } });
  events.sendAll("catalogChanged", { version: await catalogVersion(db) });
  return listedSale(db, saleId, day);
};

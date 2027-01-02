// POST /api/sales/void (CU-10, RF-VE-08; ADR-0022 §5): the whole sale is voided with its reason. What the
// customer still had goes back to the stock (CU-08), in one transaction; the void stays in the audit and in Ventas del
// día, not in Anomalías (ADR-0052 §2). Every device hears that the products changed (ADR-0029 §3). Voiding one
// already voided answers 409. What was paid of a purchase on account is given back. Of a
// paper sale voided on a later day, whether its money was given back is said by whoever voids it (keepAnswer; cashMoves reads it).
import type { Context } from "hono";
import type { Selectable, Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { businessDay } from "@backend/app/businessDay";
import { catalogVersion } from "@backend/app/catalogVersion";
import { events } from "@backend/app/events";
import { moveStock } from "@backend/app/moveStock";
import type { Database } from "@backend/db/schema";
import { givenBack } from "@shared/sales/givenBack";
import type { DaySale, VoidSale } from "@shared/sales/types";
import { accountPaid } from "./accountPaid";
import { giveMoneyBack } from "./giveMoneyBack";
import { lockCustomerOf } from "./lockCustomerOf";
import { listedSale, saleLines, saleNotFound } from "./saleLines";

type Voided = Pick<Selectable<Database["sale"]>, "day" | "is_paper" | "payment_method" | "total_cents">;

const returnedCents = async (trx: Transaction<Database>, saleId: string): Promise<number> => {
  const { cents } = await trx
    .selectFrom("sale_return")
    .select((eb) => eb.fn.sum<number | string | null>("amount_cents").as("cents"))
    .where("sale_id", "=", saleId)
    .executeTakeFirstOrThrow();
  return Number(cents ?? 0);
};

// One of the notebook, of an earlier day, that was not on account (that money is told apart) and has something left to give back:
// as the window asks it (asksMoneyBack).
const isAskedOf = async (
  trx: Transaction<Database>,
  { day, is_paper, payment_method, total_cents }: Voided,
  { saleId, today }: { saleId: string; today: string },
): Promise<boolean> => {
  const isLater = is_paper === 1 && payment_method !== "account" && day < today;
  return isLater && total_cents > (await returnedCents(trx, saleId));
};

// Kept only of what it is asked of; there, a window that did not ask (left open since the day before) voids nothing.
const keepAnswer = async (
  trx: Transaction<Database>,
  voided: Voided,
  { saleId, isMoneyBack, today }: Pick<VoidSale, "saleId" | "isMoneyBack"> & { today: string },
): Promise<void> => {
  if (isMoneyBack === undefined || !(await isAskedOf(trx, voided, { saleId, today }))) return;
  if (isMoneyBack === null)
    throw new ApiError(409, "money_back_unsaid", "Whether its money was given back has to be said.");
  await trx
    .updateTable("sale")
    .set({ is_void_money_back: isMoneyBack ? 1 : 0 })
    .where("id", "=", saleId)
    .execute();
};

export const voidSale = async (
  c: Context<AppEnv>,
  { saleId, reason, moneyBack, isMoneyBack }: VoidSale,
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
      .returning(["day", "is_paper", "payment_method", "total_cents"])
      .executeTakeFirst();
    if (!voided) {
      const sale = await trx.selectFrom("sale").select("id").where("id", "=", saleId).executeTakeFirst();
      throw sale ? new ApiError(409, "sale_voided", "The sale was already voided.") : saleNotFound();
    }
    await keepAnswer(trx, voided, { saleId, isMoneyBack, today: businessDay(now) });
    const back = (await saleLines(trx, saleId)).filter((line) => line.leftMilli > 0);
    for (const line of back)
      await moveStock(trx, {
        ...{ kind: "return", productId: line.productId, quantityMilli: line.leftMilli },
        soldBy: line.soldBy,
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

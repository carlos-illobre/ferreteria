// CU-25, RF-SC-15, RF-SC-18 (ADR-0060 §5): a sale the device kept, recorded as it was: at the price that was charged, on the
// day and at the time it was made. What does not match opens its anomaly. What nobody can accept (a product or a customer
// that does not exist, a number another sale has) is thrown for review.
import type { Transaction } from "kysely";
import { ForReview } from "@modules/offline-queue/server/forReview";
import type { Arrived } from "@modules/offline-queue/server/offlineSetup";
import { ownReasons } from "@modules/offline-queue/server/ownReasons";
import { ApiError } from "@modules/request-guard/server/apiError";
import { auditSummary } from "@backend/app/audit";
import type { Database } from "@backend/db/schema";
import type { OfflineSaleDone } from "@shared/sell/types";
import { customerMayBuy } from "./customerMayBuy";
import { offlineSaleAnomalies } from "./offlineSaleAnomalies";
import { atApprovedPrice, pricedLines, type PricedLine } from "./pricedLines";
import { readOfflineSale, type OfflineSale } from "./readOfflineSale";
import { refusalOf } from "./refusalOf";
import { subtotalOf } from "./subtotalOf";
import { sellParams } from "./sellParams";
import { writeSale } from "./writeSale";

type Trx = Transaction<Database>;

// Charged by another way with this same id: it is not that sale.
const mustBeNew = async (trx: Trx, id: string): Promise<void> => {
  const found = await trx.selectFrom("sale").select("id").where("id", "=", id).executeTakeFirst();
  if (found) throw new ForReview([ownReasons.repeated]);
};

// At the price charged, whatever it is today, and also of a product not for sale any more.
const chargedLines = async (trx: Trx, { lines }: OfflineSale): Promise<PricedLine[]> => {
  try {
    return (await pricedLines(trx, lines, { isAnyStatus: true })).map(atApprovedPrice);
  } catch (error) {
    throw error instanceof ApiError ? new ForReview([error.code]) : error;
  }
};

const customerMustExist = async (trx: Trx, sale: OfflineSale): Promise<void> => {
  const refusal = await refusalOf(customerMayBuy(trx, sale));
  if (refusal === "customer_not_found") throw new ForReview([refusal]);
};

export const recordOfflineSale = async (trx: Trx, arrived: Arrived): Promise<OfflineSaleDone> => {
  // offlineSaleReasons read it before.
  const sale = readOfflineSale(arrived.data) as OfflineSale;
  await mustBeNew(trx, arrived.id);
  const priced = await chargedLines(trx, sale);
  await customerMustExist(trx, sale);
  const params = await sellParams(trx);
  const { surcharge, total, isOffline } = sale;
  const origin = { saleId: arrived.id, userId: arrived.userId, now: arrived.doneAt, params };
  await writeSale(trx, { sale, priced, surcharge, total, writtenAt: arrived.now }, origin);
  const { surcharges, roundMultiple, manualPriceThreshold: tolerance } = params;
  const today = { surcharge: surcharges[sale.paymentMethod], roundMultiple, tolerance };
  await offlineSaleAnomalies(trx, arrived, { subtotal: subtotalOf(priced), total, surcharge, today });
  auditSummary({ type: "sell.charged", counts: { products: priced.length } });
  if (isOffline) auditSummary({ type: "sell.chargedOffline" });
  return { saleId: arrived.id, total, doneAt: arrived.doneAt.toISOString() };
};

// RF-VE-13, RF-VE-09: what both anomalies of a cash register that moved by itself have in common: one for each day, the sale that did it
// and who sold.
import { dayMonth } from "@modules/es-ar/shared/dayMonth";

export interface CashSale {
  saleId: string;
  userId: string;
  // In pesos.
  total: number;
  // When it was made and when it is written: later, if it was made without internet.
  soldAt: Date;
  writtenAt: Date;
}

export const cashCase = (
  day: string,
  { saleId, userId, total, soldAt, writtenAt }: CashSale,
): {
  key: string;
  subject: string;
  originId: string;
  userId: string;
  now: Date;
  data: { day: string; sale: { id: string; at: string; total: number } };
} => ({
  ...{ key: day, subject: `Caja del ${dayMonth(day)}`, originId: saleId, userId, now: writtenAt },
  data: { day, sale: { id: saleId, at: soldAt.toISOString(), total } },
});

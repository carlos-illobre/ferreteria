// RF-SC-15, RF-SC-18 (ADR-0060 §5): what does not match in a sale that arrived later: it fell on a day that was over or in a
// cash already closed, its time is not sure, or the surcharge or the rounding changed since. The first two, one for all
// the sales of that day. They never stop it.
import type { Transaction } from "kysely";
import type { Arrived } from "@modules/offline-queue/server/offlineSetup";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { businessDay } from "@backend/app/businessDay";
import { openAnomaly } from "@backend/app/openAnomaly";
import type { Database } from "@backend/db/schema";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { toCents } from "@shared/units/toCents";

type Trx = Transaction<Database>;

export interface OfflineTotals {
  charged: number;
  // With today's surcharge and rounding.
  expected: number;
}

// Closed after the sale: what the close expected did not count it.
const isCashClosed = async (trx: Trx, { doneAt }: Arrived): Promise<boolean> =>
  Boolean(
    await trx
      .selectFrom("cash_register")
      .select("day")
      .where("day", "=", businessDay(doneAt))
      .where("closed_at", ">", doneAt.toISOString())
      .executeTakeFirst(),
  );

export const offlineSaleAnomalies = async (
  trx: Trx,
  arrived: Arrived,
  { charged, expected }: OfflineTotals,
): Promise<void> => {
  const { id, userId, now, doneAt } = arrived;
  const day = businessDay(doneAt);
  const ofDay = { key: `${userId}:${day}`, subject: `Del ${dayMonth(day)}`, originId: null, userId, now };
  const isClosed = await isCashClosed(trx, arrived);
  if (isClosed || day !== businessDay(now))
    await openAnomaly(trx, { ...ofDay, type: "offlineLate", data: { day, isCashClosed: isClosed } });
  if (!arrived.isExact) await openAnomaly(trx, { ...ofDay, type: "offlineTime", data: { day } });
  if (toCents(charged) !== toCents(expected))
    await openAnomaly(trx, {
      ...{ type: "offlineTotal", data: { charged, expected } },
      ...{ key: id, subject: `Venta de ${formatMoney(charged)}`, originId: id, userId, now },
    });
};

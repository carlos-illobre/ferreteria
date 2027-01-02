// POST /api/sales/close (CU-10, RF-VE-09; ADR-0022 §5): the cash register of a day closes with what was counted
// in each method. The server works out what was expected with the same rule the screen shows (shared
// cashTotals), keeps both and opens an anomaly with the differences; nothing different, nothing in Anomalías.
// One that had closed by itself is counted the same way, and its anomaly closes.
// The register is read locked: closing it twice at once closes it once.
import type { Context } from "hono";
import type { Transaction } from "kysely";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { AppEnv } from "@backend/app/appEnv";
import { closeAnomaly } from "@backend/app/closeAnomaly";
import { expectedCash } from "@backend/app/expectedCash";
import { openAnomaly } from "@backend/app/openAnomaly";
import { forUpdate } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { sumBy } from "@shared/arrays/sumBy";
import { type CashClose, type CloseCash } from "@shared/sales/types";
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import { toCents } from "@shared/units/toCents";
import { cashOfDay } from "./cashOfDay";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";

const openRegister = async (trx: Transaction<Database>, day: string): Promise<number> => {
  const register = await forUpdate(
    trx.selectFrom("cash_register").select(["change_cents", "closed_at"]).where("day", "=", day),
  ).executeTakeFirst();
  if (!register) throw new ApiError(409, "cash_not_open", "The cash register of that day was not opened.");
  if (register.closed_at !== null)
    throw new ApiError(409, "cash_closed", "That cash register is already closed.");
  return register.change_cents / 100;
};

// Expected and counted in cents, by method; a method not counted counts as nothing.
const countRows = async (trx: Transaction<Database>, { day, counted }: CloseCash, change: number) =>
  (await expectedCash(trx, { day, change })).map((row) => ({
    ...row,
    counted_cents: toCents(
      counted.find(({ paymentMethod }) => paymentMethod === row.payment_method)?.amount ?? 0,
    ),
  }));

type CountRow = Awaited<ReturnType<typeof countRows>>[number];

// RF-VE-09: what Anomalías says of each method that was off, in words, as the approved design does: «Efectivo ·
// faltan $ 2.000», never a negative amount.
const differenceText = (rows: CountRow[]): string =>
  rows
    .map(({ payment_method, expected_cents, counted_cents }) => {
      const word = counted_cents < expected_cents ? "faltan" : "sobran";
      return `${paymentMethodNames[payment_method]} · ${word} ${formatMoney(Math.abs(counted_cents - expected_cents) / 100)}`;
    })
    .join(", ");

export const closeCash = async (c: Context<AppEnv>, close: CloseCash): Promise<CashClose> => {
  const { db } = c.var;
  const now = c.var.clock();
  const { userId } = c.var.session;
  const { day } = close;
  await db.transaction().execute(async (trx) => {
    const rows = await countRows(trx, close, await openRegister(trx, day));
    await trx
      .updateTable("cash_register")
      .set({ closed_at: now.toISOString(), closed_by: userId })
      .where("day", "=", day)
      .execute();
    await trx.deleteFrom("cash_count").where("day", "=", day).execute();
    await trx.insertInto("cash_count").values(rows).execute();
    // Counted at last: what its closing by itself asked for is done.
    await closeAnomaly(trx, { type: "cashAutoClosed", key: day, now });
    const off = rows.filter((row) => row.counted_cents !== row.expected_cents);
    if (!off.length) return;
    const expectedCents = sumBy(off, (row) => row.expected_cents);
    const countedCents = sumBy(off, (row) => row.counted_cents);
    await openAnomaly(trx, {
      ...{ type: "cashDifference", key: `${day}:${now.toISOString()}` },
      subject: differenceText(off),
      ...{ data: { day, expectedCents, countedCents }, originId: day, userId, now },
    });
  });
  return (await cashOfDay(db, day)).close as CashClose;
};

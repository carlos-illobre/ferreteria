// GET /api/sales/sales (CU-10): today's sales and cash register, and what the screen needs besides: who uses it
// and the time now (the open and close it records), what «Abrir la caja» proposes (the change of the last
// opening, RF-VE-13), the customers of the paper sales (RF-VE-04), how many days back they go (RF-VE-05), the
// sale steps of the returns (RF-VE-07) and the month's AI spending (RF-GE-08).
import type { Context } from "hono";
import type { Kysely } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { businessDay } from "@backend/app/businessDay";
import { readParams } from "@backend/app/readParams";
import { shopClock } from "@backend/app/shopClock";
import type { Database } from "@backend/db/schema";
import { monthSpend } from "@backend/reading/monthSpend";
import type { SalesData } from "@shared/sales/types";
import type { Customer } from "@shared/sell/types";
import { salesDay } from "./salesDay";

type Db = Kysely<Database>;

// The debt comes with Clientes y cuenta corriente (CU-14); a blocked customer no longer buys on account (RF-CC-06).
const customersOf = async (db: Db): Promise<Customer[]> => {
  const rows = await db
    .selectFrom("customer")
    .select(["id", "name", "invoice_type", "can_use_account", "blocked_at"])
    .orderBy("name")
    .execute();
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    invoiceType: row.invoice_type,
    canUseAccount: row.can_use_account === 1 && row.blocked_at === null,
    debt: null,
  }));
};

const lastChange = async (db: Db): Promise<number> => {
  const last = await db
    .selectFrom("cash_register")
    .select("change_cents")
    .orderBy("day", "desc")
    .executeTakeFirst();
  return (last?.change_cents ?? 0) / 100;
};

export const salesScreen = async (c: Context<AppEnv>): Promise<SalesData> => {
  const { db } = c.var;
  const now = c.var.clock();
  const today = businessDay(now);
  const [day, params, customers, change, spend] = await Promise.all([
    salesDay(db, now, today),
    readParams(db),
    customersOf(db),
    lastChange(db),
    monthSpend(db, now),
  ]);
  const user = c.var.session.email;
  return {
    ...{ day, today, user, now: shopClock(now), customers, spend },
    openingSample: { time: shopClock(now), by: user, change },
    paperDays: params.paperDays / 10_000,
    unitSteps: { m: params.step0 / 10_000, kg: params.step1 / 10_000, l: params.step2 / 10_000 },
  };
};

// GET /api/sales/day?date= (CU-10, RF-VE-12): the sales and the cash register of one business day; a day
// before today is named («Jueves 10/12»).
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { weekdayName } from "@modules/es-ar/shared/weekdayName";
import type { SalesDay } from "@shared/sales/types";
import { cashOfDay } from "./cashOfDay";
import { cashMoves } from "@backend/app/cashMoves";
import { daySales } from "@backend/app/daySales";
import { hourSales } from "./hourSales";

export const salesDay = async (db: Kysely<Database>, now: Date, date: string): Promise<SalesDay> => {
  const [sales, moves, cash] = await Promise.all([
    daySales(db, date),
    cashMoves(db, date),
    cashOfDay(db, date),
  ]);
  const pastLabel = date === businessDay(now) ? null : `${weekdayName(date)} ${dayMonth(date)}`;
  return { date, pastLabel, sales, moves, ...cash, ...hourSales(sales) };
};

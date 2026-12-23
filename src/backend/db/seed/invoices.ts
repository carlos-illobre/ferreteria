// The invented supplier invoices of Facturas (CU-15, RF-CO-04) for `pnpm dev:full` and the end-to-end tests,
// around the seed's day: four to pay, one of them overdue, and two paid.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";

const { erpa, threeGe, ixnova } = commonIds.suppliers;
const id = (n: number): string => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;

// [id, supplier, number, total in pesos, due in days from today, paid in days from today or null]
const invoices = [
  [id(1501), erpa, "A 0004-00018342", 1284500, -2, null],
  [id(1502), ixnova, "A 0012-00093117", 642300, 1, null],
  [id(1503), threeGe, "A 0002-00045501", 918750, 8, null],
  [id(1504), erpa, "A 0004-00018560", 356200, 15, null],
  [id(1505), threeGe, "A 0002-00044987", 774000, -6, -6],
  [id(1506), ixnova, "A 0012-00092870", 512600, -9, -9],
] as const;

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const today = businessDay(clock);
  await db
    .insertInto("supplier_invoice")
    .values(
      invoices.map(([invoiceId, supplierId, number, total, due, paid]) => ({
        ...{ id: invoiceId, supplier_id: supplierId, number, total_cents: total * 100 },
        ...{ due_day: addDays(today, due), paid_day: paid === null ? null : addDays(today, paid) },
        ...{ receiving_id: null, created_at: clock.toISOString(), day: addDays(today, -20) },
      })),
    )
    .execute();
};

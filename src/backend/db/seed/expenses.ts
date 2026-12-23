// The invented fixed costs of Costos fijos (CU-15, RF-RE-03) for `pnpm dev:full` and the end-to-end tests: the
// month's costs paid so far and three recurring ones from last month, still to confirm this month.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { Database } from "../schema";

const id = (n: number): string => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;

// [id, category, name, day of the month paid, amount in pesos]
const paid = [
  [id(1601), "Alquiler", "Alquiler del local", 1, 850000],
  [id(1602), "Sueldos", "Sueldo del mes pasado", 5, 920000],
  [id(1603), "Servicios", "Luz", 7, 86400],
  [id(1604), "Impuestos", "Ingresos brutos", 10, 145200],
  [id(1605), "Otros", "Monitoreo de la alarma", 10, 18500],
] as const;

// [last month's id, this month's id, category, name, amount in pesos]
const recurring = [
  [id(1611), id(1621), "Servicios", "Agua", 21300],
  [id(1612), id(1622), "Otros", "Seguro del local", 48000],
  [id(1613), id(1623), "Otros", "Contador", 95000],
] as const;

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const today = businessDay(clock);
  const month = today.slice(0, 7);
  const lastMonth = addDays(`${month}-01`, -1).slice(0, 7);
  // Never after today, early in the month too.
  const dayOf = (day: number): string =>
    `${month}-${String(Math.min(day, Number(today.slice(8)))).padStart(2, "0")}`;
  const createdAt = clock.toISOString();
  const row = {
    is_recurring: 0 as const,
    recurring_from_id: null,
    receipt_name: null,
    created_at: createdAt,
  };
  await db
    .insertInto("fixed_cost")
    .values([
      ...paid.map(([costId, category, name, day, amount]) => ({
        ...{ ...row, id: costId, category, name, amount_cents: amount * 100, month },
        paid_day: dayOf(day),
      })),
      ...recurring.map(([firstId, , category, name, amount]) => ({
        ...{ ...row, id: firstId, category, name, amount_cents: amount * 100, month: lastMonth },
        ...{ paid_day: `${lastMonth}-15`, is_recurring: 1 as const },
      })),
      ...recurring.map(([firstId, costId, category, name, amount]) => ({
        ...{ ...row, id: costId, category, name, amount_cents: amount * 100, month, paid_day: null },
        ...{ is_recurring: 1 as const, recurring_from_id: firstId },
      })),
    ])
    .execute();
};

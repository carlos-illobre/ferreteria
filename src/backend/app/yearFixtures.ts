// Tests only (ADR-0046): a year of invented use of the shop, for the tests that compare figures over many cases and the
// ones that time a requirement over a full database: sales of every kind (on account, on paper, voided, returned in part
// or whole, with goods whose cost changes), their stock movements and the counts. Always the same for the same size.
import type { Insertable, Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { commonIds } from "@backend/db/seed/commonIds";
import { addDays } from "@modules/es-ar/shared/addDays";
import { paymentMethodIds } from "@shared/sell/schemas";
import { addShop } from "./yearShopFixtures";

export type Row<Table extends keyof Database> = Insertable<Database[Table]>;

export interface YearSize {
  products: number;
  days: number;
  salesPerDay: number;
  linesPerSale: number;
}

export interface Dice {
  // From 0 to below `sides`.
  roll: (sides: number) => number;
  // One of these.
  of: <One>(all: readonly One[]) => One;
  // True so many times in a hundred.
  chance: (percent: number) => boolean;
  // One thing so many times in a hundred, and another the rest.
  when: <One, Other>(percent: number, one: One, other: Other) => One | Other;
}

// Numbers that look random and are the same each time (mulberry32).
export const newDice = (seed: number): Dice => {
  let state = seed;
  const next = (): number => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
  const roll = (sides: number): number => Math.floor(next() * sides);
  const chance = (percent: number): boolean => roll(100) < percent;
  return {
    roll,
    chance,
    of: (all) => all[roll(all.length)] as (typeof all)[number],
    when: (percent, one, other) => (chance(percent) ? one : other),
  };
};

// In pieces: a statement takes so many values.
export const insertAll = async <Table extends keyof Database>(
  db: Kysely<Database>,
  table: Table,
  rows: Row<Table>[],
): Promise<void> => {
  for (let from = 0; from < rows.length; from += 1000)
    await db
      .insertInto(table)
      .values(rows.slice(from, from + 1000))
      .execute();
};

export const productId = (index: number): string => `year-p${String(index).padStart(6, "0")}`;
export const customerId = (index: number): string => `year-c${index}`;
export const CUSTOMERS = 20;

interface Rows {
  sale: Row<"sale">[];
  sale_line: Row<"sale_line">[];
  sale_return: Row<"sale_return">[];
  sale_return_line: Row<"sale_return_line">[];
  stock_movement: Row<"stock_movement">[];
  account_payment: Row<"account_payment">[];
  account_imputation: Row<"account_imputation">[];
}

const saleOf = (dice: Dice, id: string, day: string): Row<"sale"> => {
  const at = `${day}T${12 + dice.roll(9)}:${String(dice.roll(60)).padStart(2, "0")}:00.000Z`;
  const method = dice.of(paymentMethodIds);
  return {
    ...{ id, day, created_at: at, payment_method: method, surcharge_e2: 0 },
    // A paper sale has no time (RF-VE-05).
    ...dice.when(4, { sold_at: null, is_paper: 1 as const }, { sold_at: at, is_paper: 0 as const }),
    ...{ invoice_type: dice.when(30, "A" as const, "B" as const), total_cents: 1000 + dice.roll(9_000_000) },
    ...{ customer_id: method === "account" ? customerId(dice.roll(CUSTOMERS)) : null },
    ...dice.when(3, { voided_at: at, void_reason: "Error" }, { voided_at: null, void_reason: null }),
  };
};

const lineOf = (
  dice: Dice,
  { sale, position, products }: { sale: Row<"sale">; position: number; products: number },
) => {
  const line: Row<"sale_line"> = {
    ...{ id: `${sale.id}-${position}`, sale_id: sale.id, position },
    // Some sell much more than others.
    ...{ product_id: productId(dice.roll(dice.chance(50) ? Math.ceil(products / 20) : products)) },
    ...{ quantity_milli: 500 * (1 + dice.roll(12)), unit_price_e4: 1 + dice.roll(90_000_000) },
    ...{ unit_cost_e4: 1 + dice.roll(60_000_000), markup_e2: 5000, is_manual_price: 0 },
  };
  return line;
};

// Part of it or all of it, in one return or in two.
const returnOf = (dice: Dice, rows: Rows, sale: Row<"sale">): void => {
  const lines = rows.sale_line.slice(-1);
  for (const number of dice.chance(30) ? [1, 2] : [1]) {
    const id = `${sale.id}-r${number}`;
    rows.sale_return.push({
      ...{ id, sale_id: sale.id, reason: "No servía", amount_cents: dice.roll(sale.total_cents / 2) },
      ...{ created_at: sale.created_at, day: sale.day },
    });
    for (const line of lines)
      rows.sale_return_line.push({
        ...{
          return_id: id,
          sale_line_id: line.id,
          quantity_milli: line.quantity_milli / (dice.chance(50) ? 2 : 4),
        },
      });
  }
};

const movementOf = (sale: Row<"sale">, line: Row<"sale_line">): Row<"stock_movement"> => ({
  ...{ id: `m-${line.id}`, product_id: line.product_id, kind: "sale", quantity_milli: -line.quantity_milli },
  ...{ stock_after_milli: 0, origin_id: sale.id, write_off_reason: null, reason_text: null },
  ...{ user_id: commonIds.users[0], created_at: sale.created_at, day: sale.day },
});

// RF-CC-05: what was bought on account is paid within two months, nearly always.
const paymentsOf = (rows: Rows, dice: Dice, sale: Row<"sale">): void => {
  if (!sale.customer_id || dice.chance(5)) return;
  const id = `paid-${sale.id}`;
  rows.account_payment.push({
    ...{ id, customer_id: sale.customer_id, amount_cents: sale.total_cents, payment_method: "cash" },
    ...{ created_at: sale.created_at, day: sale.day },
  });
  rows.account_imputation.push({
    ...{ payment_id: id, sale_id: sale.id, amount_cents: sale.total_cents, is_settled: 1 },
  });
};

const addSale = (
  rows: Rows,
  { dice, sale, size, isOld }: { dice: Dice; sale: Row<"sale">; size: YearSize; isOld: boolean },
): void => {
  rows.sale.push(sale);
  for (let position = 0; position < size.linesPerSale; position += 1) {
    const line = lineOf(dice, { sale, position, products: size.products });
    rows.sale_line.push(line);
    rows.stock_movement.push(movementOf(sale, line));
  }
  if (dice.chance(5)) returnOf(dice, rows, sale);
  if (isOld) paymentsOf(rows, dice, sale);
};

const salesOf = (dice: Dice, today: string, size: YearSize): Rows => {
  const rows: Rows = {
    sale: [],
    sale_line: [],
    sale_return: [],
    sale_return_line: [],
    stock_movement: [],
    account_payment: [],
    account_imputation: [],
  };
  for (let ago = size.days - 1; ago >= 0; ago -= 1)
    for (let number = 0; number < size.salesPerDay; number += 1)
      addSale(rows, {
        dice,
        size,
        isOld: ago > 60,
        sale: saleOf(dice, `year-s${ago}-${number}`, addDays(today, -ago)),
      });
  return rows;
};

// today: its last day.
export const addYear = async (db: Kysely<Database>, today: string, size: YearSize): Promise<void> => {
  const dice = newDice(7);
  await addShop(db, { dice, today, size });
  const rows = salesOf(dice, today, size);
  await db.transaction().execute(async (trx) => {
    for (const table of [
      "sale",
      "sale_line",
      "sale_return",
      "sale_return_line",
      "stock_movement",
      "account_payment",
      "account_imputation",
    ] as const)
      await insertAll(trx, table, rows[table] as Row<typeof table>[]);
  });
};

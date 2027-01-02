// Tests only (ADR-0046): the sales of the invented year of use (yearFixtures): of every kind (on account, on paper, made
// without internet, voided, returned in part or whole, with goods whose cost changes), with their stock movements and
// what was paid of them.
import { commonIds } from "@backend/db/seed/commonIds";
import { addDays } from "@modules/es-ar/shared/addDays";
import { paymentMethodIds } from "@shared/sell/schemas";
import { CUSTOMERS, customerId, type Dice, productId, type Row, type YearSize } from "./yearDiceFixtures";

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
  // Made without internet, it arrives another day and belongs to the one it was made (ADR-0060).
  const arrived = dice.when(5, `${addDays(day, 2)}T13:00:00.000Z`, at);
  return {
    ...{ id, day, created_at: arrived, payment_method: method, surcharge_e2: 0 },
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
    unit_cost_e4: 1 + dice.roll(60_000_000),
    // At a price by hand, or with a markup (RF-PR-05).
    ...dice.when(
      20,
      { markup_e2: null, is_manual_price: 1 as const },
      { markup_e2: 5000, is_manual_price: 0 as const },
    ),
    // RF-PR-08: the supplier's discount, offered and taken; and the one the cost has.
    ...{ supplier_discount_e2: dice.when(10, 1500, null), cost_discount_e2: dice.when(60, 2000, null) },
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

// RF-CC-05: what was bought on account is paid within two months, nearly always; the latest, some in part.
const paymentsOf = (
  rows: Rows,
  { dice, sale, isOld }: { dice: Dice; sale: Row<"sale">; isOld: boolean },
): void => {
  const { unpaid, amount_cents, is_settled } = isOld
    ? { unpaid: 5, amount_cents: sale.total_cents, is_settled: 1 as const }
    : { unpaid: 70, amount_cents: 1 + dice.roll(sale.total_cents), is_settled: 0 as const };
  if (!sale.customer_id || dice.chance(unpaid)) return;
  const id = `paid-${sale.id}`;
  rows.account_payment.push({
    ...{ id, customer_id: sale.customer_id, amount_cents, payment_method: "cash" },
    ...{ created_at: sale.created_at, day: sale.day },
  });
  rows.account_imputation.push({
    ...{ payment_id: id, sale_id: sale.id, amount_cents, is_settled },
  });
};

const addSale = (
  rows: Rows,
  { dice, sale, size, isOld }: { dice: Dice; sale: Row<"sale">; size: YearSize; isOld: boolean },
): void => {
  // RF-VE-19: on paper nobody knows who sold. Without the dice, so the rest stays the same.
  const charged_by = sale.is_paper ? null : (commonIds.users[rows.sale.length % 3] as string);
  rows.sale.push({ ...sale, charged_by });
  for (let position = 0; position < size.linesPerSale; position += 1) {
    const line = lineOf(dice, { sale, position, products: size.products });
    rows.sale_line.push(line);
    rows.stock_movement.push(movementOf(sale, line));
  }
  if (dice.chance(5)) returnOf(dice, rows, sale);
  paymentsOf(rows, { dice, sale, isOld });
};

export const salesOf = (dice: Dice, today: string, size: YearSize): Rows => {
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

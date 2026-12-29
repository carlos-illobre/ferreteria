// Tests only (ADR-0046): the money and the goods of the invented year of use (yearFixtures) that are not its sales: the
// suppliers' invoices, the fixed costs, what the customers paid of their accounts and what was received.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { commonIds } from "@backend/db/seed/commonIds";
import { addDays } from "@modules/es-ar/shared/addDays";
import { CUSTOMERS, customerId, insertAll, productId, type Row } from "./yearDiceFixtures";
import type { Shop } from "./yearShopFixtures";

const suppliers = Object.values(commonIds.suppliers);
const at = (day: string): string => `${day}T13:00:00.000Z`;
// Of each thing that happens a few times a month.
const some = <One>(of: (index: number) => One): One[] => Array.from({ length: 120 }, (_, index) => of(index));
const dayOf = ({ dice, today, size }: Shop): string => addDays(today, -dice.roll(size.days));
const centsOf = ({ dice }: Shop): number => 1 + dice.roll(90_000_000);

const invoiceOf = (shop: Shop, index: number): Row<"supplier_invoice"> => {
  const day = dayOf(shop);
  return {
    ...{ id: `year-i${index}`, supplier_id: shop.dice.of(suppliers), number: `A 0009-${index}` },
    ...{ total_cents: centsOf(shop), due_day: day, paid_day: shop.dice.when(70, day, null) },
    ...{ receiving_id: null, created_at: at(day), day },
  };
};

const costOf = (shop: Shop, index: number): Row<"fixed_cost"> => ({
  ...{
    id: `year-f${index}`,
    category: shop.dice.of(["Alquiler", "Servicios", "Otros", "Vieja"]),
    name: "Costo",
  },
  ...{ amount_cents: centsOf(shop), paid_day: shop.dice.when(80, dayOf(shop), null), month: "2026-12" },
  ...{ is_recurring: 0, recurring_from_id: null, receipt_name: null, created_at: at(shop.today) },
});

const paymentOf = (shop: Shop, index: number): Row<"account_payment"> => {
  const day = dayOf(shop);
  return {
    ...{
      id: `year-a${index}`,
      customer_id: customerId(shop.dice.roll(CUSTOMERS)),
      amount_cents: centsOf(shop),
    },
    ...{ payment_method: "cash", created_at: at(day), day },
  };
};

export const addMoney = async (db: Kysely<Database>, shop: Shop): Promise<void> => {
  await insertAll(
    db,
    "supplier_invoice",
    some((index) => invoiceOf(shop, index)),
  );
  await insertAll(
    db,
    "fixed_cost",
    some((index) => costOf(shop, index)),
  );
  await insertAll(
    db,
    "account_payment",
    some((index) => paymentOf(shop, index)),
  );
};

export const addReceivings = async (db: Kysely<Database>, { dice, today, size }: Shop): Promise<void> => {
  const receivings = some((index): Row<"receiving"> => {
    const day = addDays(today, -dice.roll(size.days));
    return {
      ...{ id: `year-r${index}`, supplier_id: dice.of(suppliers), order_id: null, number: `R ${index}` },
      ...{ note_day: day, created_at: at(day), day },
    };
  });
  await insertAll(db, "receiving", receivings);
  const lines = receivings.map(({ id }): Row<"receiving_line"> => ({
    ...{ id: `${id}-0`, receiving_id: id, position: 0, product_id: productId(dice.roll(size.products)) },
    ...{ read_text: "", quantity_milli: 250 * (1 + dice.roll(40)), units_per_pack: 1 },
    ...{ unit_price_e4: 1 + dice.roll(9_000_000) },
  }));
  await insertAll(db, "receiving_line", lines);
};

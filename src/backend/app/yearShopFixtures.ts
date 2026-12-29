// Tests only (ADR-0046): what the invented year of use (yearFixtures) has besides its sales: the products, some counted
// and some linked, the customers and what they paid, the orders with their discounts, what was received, the suppliers'
// invoices and the fixed costs.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { commonIds } from "@backend/db/seed/commonIds";
import { addDays } from "@modules/es-ar/shared/addDays";
import { addMoney, addReceivings } from "./yearMoneyFixtures";
import {
  CUSTOMERS,
  customerId,
  type Dice,
  insertAll,
  productId,
  type Row,
  type YearSize,
} from "./yearDiceFixtures";

export interface Shop {
  dice: Dice;
  today: string;
  size: YearSize;
}

const suppliers = Object.values(commonIds.suppliers);
const user = commonIds.users[0];
const at = (day: string): string => `${day}T13:00:00.000Z`;
// Of each thing that happens a few times a month.
const SOME = 120;
const some = <One>(of: (index: number) => One): One[] =>
  Array.from({ length: SOME }, (_, index) => of(index));

// One in fifty came in a delivery note and was linked to the one before it (RF-CO-08).
const stateOf = (dice: Dice, index: number): Pick<Row<"product">, "code" | "status" | "linked_product_id"> =>
  index % 50 === 49
    ? { code: null, status: "provisional", linked_product_id: productId(index - 1) }
    : { code: `Y${index}`, status: dice.when(5, "discontinued", "listed"), linked_product_id: null };

const productOf = ({ dice, today }: Shop, index: number): Row<"product"> => {
  const name = `Producto ${String(index).padStart(6, "0")}`;
  return {
    ...{ id: productId(index), supplier_id: dice.of(suppliers), name, search_text: name.toLowerCase() },
    ...{ list_price_e4: 1 + dice.roll(90_000_000), is_list_with_vat: dice.when(20, 1, 0) },
    ...{ vat_rate_e2: dice.of([2100, 1050]), stock_milli: 1000 * (dice.roll(40) - 4) },
    ...{
      is_counted: dice.when(50, 1, 0),
      location: dice.when(50, `Pasillo ${dice.roll(9)} · Estante A`, null),
    },
    ...{ min_stock_milli: dice.when(20, 5000, null), catalog_version: 1, created_at: at(today) },
    ...stateOf(dice, index),
  };
};

const countOf = (
  { dice, today, size }: Shop,
  product: Row<"product">,
  number: number,
): Row<"stock_movement"> => {
  const day = addDays(today, -dice.roll(size.days));
  return {
    ...{ id: `count-${product.id}-${number}`, product_id: product.id, kind: "count", quantity_milli: 0 },
    ...{ stock_after_milli: product.stock_milli, origin_id: null, write_off_reason: null, reason_text: null },
    ...{ user_id: user, created_at: at(day), day },
  };
};

const addProducts = async (db: Kysely<Database>, shop: Shop): Promise<void> => {
  const products = Array.from({ length: shop.size.products }, (_, index) => productOf(shop, index));
  await insertAll(db, "product", products);
  const counted = products.filter(({ is_counted }) => is_counted === 1);
  await insertAll(
    db,
    "stock_movement",
    counted.flatMap((product) => [0, 1].map((number) => countOf(shop, product, number))),
  );
};

const addOrders = async (db: Kysely<Database>, { dice, today, size }: Shop): Promise<void> => {
  const orders = some((index): Row<"purchase_order"> => {
    const day = addDays(today, -dice.roll(size.days));
    return {
      ...{ id: `year-o${index}`, number: 5000 + index, supplier_id: dice.of(suppliers), created_at: at(day) },
      ...{
        status: dice.of(["sent", "partial", "received", "cancelled"] as const),
        discount_e2: 100 * dice.roll(40),
      },
      ...{ created_day: day, sent_day: day },
    };
  });
  await insertAll(db, "purchase_order", orders);
  const lines = orders.flatMap((order) =>
    Array.from({ length: 10 }, (_, position): Row<"purchase_order_line"> => ({
      ...{
        id: `${order.id}-${position}`,
        order_id: order.id,
        position,
        product_id: productId(dice.roll(size.products)),
      },
      ...{ list_price_e4: 1_000_000, quantity_milli: 1000, received_milli: 0 },
      ...{ discount_e2: dice.chance(30) ? 100 * dice.roll(40) : null },
    })),
  );
  await insertAll(db, "purchase_order_line", lines);
};

export const addShop = async (db: Kysely<Database>, shop: Shop): Promise<void> => {
  const customers = Array.from({ length: CUSTOMERS }, (_, index) => ({
    ...{
      id: customerId(index),
      name: `Cliente ${index}`,
      description: "",
      logo_hash: null,
      invoice_type: "B" as const,
    },
    ...{ cuit: null, can_use_account: 1 as const, blocked_at: null, created_at: at(shop.today) },
  }));
  await db.transaction().execute(async (trx) => {
    await insertAll(trx, "customer", customers);
    await addProducts(trx, shop);
    await addOrders(trx, shop);
    await addMoney(trx, shop);
    await addReceivings(trx, shop);
  });
};

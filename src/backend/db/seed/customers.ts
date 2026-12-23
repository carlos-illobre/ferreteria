// The invented customers (CU-14, RF-CC-01..07, RF-VE-03, RF-VE-04) for `pnpm dev:full` and the end-to-end tests: a
// company with invoice A that does not buy on account, a plumber who owes two purchases (one paid in part), an
// electrician who took something at a manual price, a blocked neighbour who still owes and a smith who owes nothing.
// Their account sales are lines of the common products, priced as Vender priced them then, and older than the 30 days
// Inventario measures (RF-IN-10), so its progress reads only its own sales. Invented names only.
import type { Insertable, Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { addDays } from "@modules/es-ar/shared/addDays";
import { priceFromCost } from "@shared/sell/priceFromCost";
import { toE4 } from "@shared/units/toE4";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";
import { commonProducts, type SeedProduct } from "./commonProducts";

type Row<Table extends keyof Database> = Insertable<Database[Table]>;

const id = (n: number): string => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;
const { products } = commonIds;
const day = 86_400_000;

export const customerIds = {
  losAlamos: id(1701),
  ruiz: id(1702),
  donTito: id(1703),
  neighbour: id(1704),
  gomez: id(1705),
};

// [customer, days ago, lines: [product, quantity, the markup %, or a manual price with what the product cost then]]
type SeedLine = [string, number, number | { manual: number; cost: number }];
const sales: [string, number, SeedLine[]][] = [
  [customerIds.ruiz, 45, [[products.cable, 30, 100]]],
  [
    customerIds.ruiz,
    35,
    [
      [products.tape, 4, 80],
      [products.silicone, 2, 100],
    ],
  ],
  [customerIds.donTito, 33, [[products.wrench, 1, { manual: 20000, cost: 10000 }]]],
  [customerIds.neighbour, 41, [[products.screw, 100, 150]]],
];

const customerRows = (createdAt: string, blockedAt: string): Row<"customer">[] => {
  const row = {
    description: "",
    logo_hash: null,
    invoice_type: "B" as const,
    cuit: null,
    can_use_account: 1 as const,
  };
  const at = { blocked_at: null, created_at: createdAt };
  return [
    {
      ...{ ...row, ...at, id: customerIds.losAlamos, name: "Constructora Los Álamos" },
      ...{ description: "Paga en el momento", invoice_type: "A", cuit: "30-00000000-0", can_use_account: 0 },
    },
    { ...row, ...at, id: customerIds.ruiz, name: "Plomería Ruiz", description: "Plomero del barrio" },
    { ...row, ...at, id: customerIds.donTito, name: "Electricidad Don Tito" },
    { ...row, ...at, id: customerIds.neighbour, name: "Vecino de la esquina", blocked_at: blockedAt },
    { ...row, ...at, id: customerIds.gomez, name: "Herrería Hermanos Gómez" },
  ];
};

type Priced = Pick<Row<"sale_line">, "unit_price_e4" | "unit_cost_e4" | "markup_e2" | "is_manual_price">;

// The common products' lists do not include VAT (21 %).
const pricedAt = (listPrice: number, markup: number): Priced => {
  const facts = { id: "", listPrice, listIncludesVat: false, vatRate: 21, lastOrderDiscount: null };
  const { unitPrice, withVat } = priceFromCost(facts, markup, null);
  return {
    unit_price_e4: toE4(unitPrice),
    unit_cost_e4: toE4(withVat),
    markup_e2: markup * 100,
    is_manual_price: 0,
  };
};

const pricedOf = (productId: string, how: SeedLine[2]): Priced => {
  if (typeof how === "number")
    return pricedAt((commonProducts.find((each) => each.id === productId) as SeedProduct).listPrice, how);
  return {
    unit_price_e4: toE4(how.manual),
    unit_cost_e4: toE4(how.cost),
    markup_e2: null,
    is_manual_price: 1,
  };
};

const lineRow = (
  saleNumber: number,
  [productId, quantity, how]: SeedLine,
  position: number,
): Row<"sale_line"> => ({
  ...{ id: id(saleNumber + 1 + position), sale_id: id(saleNumber), position, product_id: productId },
  ...{ quantity_milli: quantity * 1000, supplier_discount_e2: null, ...pricedOf(productId, how) },
});

// In pesos, rounded up to $ 100 as Vender charged it (RF-PR-06), in cents.
const totalCents = (lines: Row<"sale_line">[]): number =>
  Math.ceil(lines.reduce((sum, line) => sum + (line.unit_price_e4 * line.quantity_milli) / 1e7, 0) / 100) *
  10_000;

const saleRows = (clock: Date) =>
  sales.map(([customerId, ago, lines], index) => {
    const saleNumber = 1711 + index * 10;
    const at = new Date(clock.getTime() - ago * day).toISOString();
    const lineRows = lines.map((line, position) => lineRow(saleNumber, line, position));
    const sale: Row<"sale"> = {
      ...{ id: id(saleNumber), sold_at: at, day: addDays(businessDay(clock), -ago), is_paper: 0 },
      ...{ payment_method: "account", invoice_type: "B", customer_id: customerId, surcharge_e2: 0 },
      ...{ total_cents: totalCents(lineRows), voided_at: null, void_reason: null, created_at: at },
    };
    return { sale, lines: lineRows };
  });

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const rows = saleRows(clock);
  await db
    .insertInto("customer")
    .values(customerRows(clock.toISOString(), new Date(clock.getTime() - 15 * day).toISOString()))
    .execute();
  await db
    .insertInto("sale")
    .values(rows.map(({ sale }) => sale))
    .execute();
  await db
    .insertInto("sale_line")
    .values(rows.flatMap(({ lines }) => lines))
    .execute();
  // RF-CC-05: Ruiz paid $ 20.000 of its oldest purchase a week ago.
  const paidAt = new Date(clock.getTime() - 7 * day);
  await db
    .insertInto("account_payment")
    .values({
      ...{ id: id(1791), customer_id: customerIds.ruiz, amount_cents: 2_000_000, payment_method: "cash" },
      ...{ created_at: paidAt.toISOString(), day: businessDay(paidAt) },
    })
    .execute();
  await db
    .insertInto("account_imputation")
    .values({ payment_id: id(1791), sale_id: id(1711), amount_cents: 2_000_000, is_settled: 0 })
    .execute();
};

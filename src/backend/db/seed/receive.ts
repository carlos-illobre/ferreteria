// The invented data of Recepción (CU-13) for `pnpm dev:full` and the end-to-end tests: the supplier the invented
// reader reads on every delivery note (backend/reading/mocks), two of its products, one bought by the box of ten
// (RF-IN-09), and its order P-0038, sent a week ago and late: the note brings one screw box less than ordered
// (RF-CO-07), the tape at another price (RF-CO-09) and a line in no list (RF-CO-08).
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { paramCatalog } from "@shared/admin/paramCatalog";
import { productSearchText } from "@shared/catalog/productSearchText";
import { addDays } from "@modules/es-ar/shared/addDays";
import type { Database } from "../schema";

const id = (n: number): string => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;

export const receiveIds = {
  supplier: id(21),
  screws: id(201),
  tape: id(202),
  order: id(538),
} as const;

// With how many the order asks for: its 10 % discount leaves the screws at $ 4.500, as the note says.
const products = [
  {
    id: receiveIds.screws,
    code: "1001",
    name: "Tornillo autoperforante 8x1 (x100)",
    pack: null,
    priceE4: 50_000_000,
    ordered: 3,
  },
  {
    id: receiveIds.tape,
    code: "1002",
    name: "Cinta aisladora 20 m negra",
    pack: 10,
    priceE4: 12_100_000,
    ordered: 10,
  },
];

const productRows = (now: string) =>
  products.map(({ id: productId, code, name, pack, priceE4 }) => ({
    ...{ id: productId, supplier_id: receiveIds.supplier, code, name, brand: null, presentation: null },
    ...{ search_text: productSearchText({ name, brand: null, code, presentation: null }) },
    ...{ units_per_pack: pack, list_price_e4: priceE4, is_list_with_vat: 0 as const },
    ...{ vat_rate_e2: paramCatalog.vat.initial * 100, is_vat_general: 1 as const },
    ...{ status: "listed" as const, stock_milli: 0, is_counted: 0 as const },
    ...{ catalog_version: 1, created_at: now },
  }));

const orderRow = (now: string, today: string) => ({
  ...{ id: receiveIds.order, number: 38, supplier_id: receiveIds.supplier },
  ...{ status: "sent" as const, discount_e2: 1000, created_at: now },
  ...{ created_day: addDays(today, -8), sent_day: addDays(today, -8), expected_day: addDays(today, -5) },
  ...{
    received_day: null,
    cancelled_day: null,
    sent_total_cents: 2_439_000,
    sent_line_count: products.length,
  },
});

const lineRows = () =>
  products.map(({ id: productId, priceE4, ordered }, position) => ({
    ...{ id: id(540 + position), order_id: receiveIds.order, position, product_id: productId },
    ...{ list_price_e4: priceE4, offer_price_e4: null, discount_e2: null },
    ...{ quantity_milli: ordered * 1000, received_milli: 0 },
  }));

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const now = clock.toISOString();
  const supplier = { id: receiveIds.supplier, name: "Proveedor de prueba", created_at: now };
  await db.insertInto("supplier").values(supplier).execute();
  await db.insertInto("product").values(productRows(now)).execute();
  await db
    .insertInto("purchase_order")
    .values(orderRow(now, businessDay(clock)))
    .execute();
  await db.insertInto("purchase_order_line").values(lineRows()).execute();
};

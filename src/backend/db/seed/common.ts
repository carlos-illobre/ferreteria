// The common invented data (plan B2): three users, three suppliers and eight products, some counted. Every
// feature's seed adds what it needs on top. No real people: invented emails only.
import type { Insertable, Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";
import { commonProducts, type SeedProduct } from "./commonProducts";

type Row<Table extends keyof Database> = Insertable<Database[Table]>;

const supplierNames = { erpa: "ERPA", threeGe: "3GE", ixnova: "IXNOVA" };

// Lower case without accents (ADR-0022 §4).
const searchText = (product: SeedProduct): string =>
  [product.name, product.brand, product.code, product.presentation]
    .join(" ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const productRow = (product: SeedProduct, now: string): Row<"product"> => ({
  id: product.id,
  supplier_id: product.supplierId,
  code: product.code,
  name: product.name,
  brand: product.brand,
  presentation: product.presentation,
  search_text: searchText(product),
  units_per_pack: product.unitsPerPack,
  list_price_e4: Math.round(product.listPrice * 10_000),
  is_list_with_vat: 0,
  vat_rate_e2: 2100,
  unit: product.unit,
  status: "listed",
  stock_milli: Math.round((product.stock ?? 0) * 1000),
  is_counted: product.stock === null ? 0 : 1,
  catalog_version: 1,
  created_at: now,
});

// CU-08: a counted product got its stock from a count.
const countRows = (clock: Date): Row<"stock_movement">[] =>
  commonProducts.flatMap(({ id, stock }, index) =>
    stock === null
      ? []
      : [
          {
            id: `00000000-0000-7000-8000-${String(1001 + index).padStart(12, "0")}`,
            product_id: id,
            kind: "count",
            quantity_milli: Math.round(stock * 1000),
            stock_after_milli: Math.round(stock * 1000),
            user_id: commonIds.users[0],
            created_at: clock.toISOString(),
            day: businessDay(clock),
          },
        ],
  );

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const now = clock.toISOString();
  const users = commonIds.users.map((id, index) => ({
    id,
    email: `usuario${index + 1}@ejemplo.com`,
    created_at: now,
  }));
  await db.insertInto("authorized_user").values(users).execute();
  const suppliers = Object.entries(commonIds.suppliers).map(([key, id]) => ({
    id,
    name: supplierNames[key as keyof typeof supplierNames],
    created_at: now,
  }));
  await db.insertInto("supplier").values(suppliers).execute();
  await db
    .insertInto("product")
    .values(commonProducts.map((product) => productRow(product, now)))
    .execute();
  const barcodes = commonProducts.flatMap(({ id, barcode }) =>
    barcode === null ? [] : [{ code: barcode, product_id: id, is_from_list: 1 as const, created_at: now }],
  );
  await db.insertInto("product_barcode").values(barcodes).execute();
  await db.insertInto("stock_movement").values(countRows(clock)).execute();
  await db.updateTable("counter").set({ value: 1 }).where("name", "=", "catalog").execute();
};

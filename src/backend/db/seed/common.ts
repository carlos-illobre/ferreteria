// The common invented data (plan B2): three users with their roles, three suppliers and eight products, some
// counted. Every feature's seed adds what it needs on top. No real people: invented emails only.
import type { Insertable, Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { productSearchText } from "@shared/catalog/productSearchText";
import { paramCatalog } from "@shared/admin/paramCatalog";
import { toE4 } from "@shared/units/toE4";
import type { Database } from "../schema";
import { commonIds } from "./commonIds";
import { commonRoles } from "./commonRoles";
import { commonProducts, type SeedProduct } from "./commonProducts";

type Row<Table extends keyof Database> = Insertable<Database[Table]>;

const supplierNames = { erpa: "ERPA", threeGe: "3GE", ixnova: "IXNOVA" };

// Of the three, only IXNOVA's list says each product's rate; the others' take the general one (RF-PR-16).
const vatOf = ({ supplierId }: SeedProduct): Pick<Row<"product">, "vat_rate_e2" | "is_vat_general"> =>
  supplierId === commonIds.suppliers.ixnova
    ? { vat_rate_e2: 2100, is_vat_general: 0 }
    : { vat_rate_e2: paramCatalog.vat.initial * 100, is_vat_general: 1 };

const productRow = (product: SeedProduct, now: string): Row<"product"> => ({
  id: product.id,
  supplier_id: product.supplierId,
  code: product.code,
  name: product.name,
  brand: product.brand,
  presentation: product.presentation,
  search_text: productSearchText(product),
  units_per_pack: product.unitsPerPack,
  list_price_e4: toE4(product.listPrice),
  is_list_with_vat: 0,
  ...vatOf(product),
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
  await commonRoles(db, now, { everything: [commonIds.users[0]], counter: commonIds.users.slice(1) });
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

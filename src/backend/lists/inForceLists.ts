// RF-LP-07 ADR-0067 §4 §8: what each supplier has in force, for the process apart to compare the new list with.
import type { Kysely } from "kysely";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import type { CheckedSheet } from "./replaceSheet";
import { dayInName } from "./dayInName";
import type { InForce, InForceProduct } from "./settle/inForce";

interface Listed {
  supplierId: string;
  product: InForceProduct;
}
// The newest import of each supplier, by its name.
const lastImports = async (db: Kysely<Database>) => {
  const rows = await db
    .selectFrom("list_import")
    .innerJoin("supplier", "supplier.id", "list_import.supplier_id")
    .leftJoin("supplier_sheet as sheet", (join) =>
      join.onRef("sheet.supplier_id", "=", "supplier.id").on("sheet.state", "=", "current"),
    )
    .select(["supplier.id", "supplier.name", "list_import.id as import_id", "list_import.file_name"])
    .select(["list_import.imported_at", "list_import.is_with_vat", "list_import.file_hash", "list_day"])
    .select(["sheet.uploaded_at", "sheet.checked"])
    .orderBy("list_import.imported_at")
    .orderBy("list_import.id")
    .execute();
  return new Map(rows.map((row) => [row.id, row]));
};

const barcodesOf = async (db: Kysely<Database>): Promise<Map<string, string[]>> => {
  const found = new Map<string, string[]>();
  for (const { product_id, code } of await db
    .selectFrom("product_barcode")
    .select(["product_id", "code"])
    .execute())
    found.set(product_id, [...(found.get(product_id) ?? []), code]);
  return found;
};

const textsOf = (checked: string | null): string[] | null =>
  checked === null ? null : ((JSON.parse(checked) as Partial<CheckedSheet>).looseTexts ?? null);

const listedProducts = async (db: Kysely<Database>): Promise<Listed[]> => {
  const rows = await db
    .selectFrom("product")
    .select(["id", "supplier_id", "code", "name", "brand", "list_price_e4", "supplier_price_e4"])
    .select(["vat_rate_e2", "is_vat_general", "list_sheet", "list_row", "offer_price_e4", "units_per_pack"])
    .where("code", "is not", null)
    .where("list_price_e4", "is not", null)
    .where("status", "!=", "discontinued")
    .$narrowType<{ code: string; list_price_e4: number }>()
    .execute();
  const barcodes = await barcodesOf(db);
  return rows.map((row) => ({
    supplierId: row.supplier_id,
    product: {
      ...{ code: row.code, name: row.name, brand: row.brand, barcodes: barcodes.get(row.id) ?? [] },
      ...{ priceE4: row.list_price_e4, suggestedE4: row.supplier_price_e4 },
      ...{ offerE4: row.offer_price_e4, unitsPerPack: row.units_per_pack },
      vatRateE2: row.is_vat_general ? null : row.vat_rate_e2,
      ...{ sheet: row.list_sheet, row: row.list_row },
    },
  }));
};

export const inForceLists = async (db: Kysely<Database>): Promise<Record<string, InForce>> => {
  const [imports, products, { symbolic }] = [
    await lastImports(db),
    await listedProducts(db),
    await readParams(db),
  ];
  return Object.fromEntries(
    [...imports].map(([id, last]) => [
      last.name,
      {
        ...{ importId: last.import_id, uploadedAt: last.uploaded_at ?? last.imported_at },
        ...{ day: last.list_day ?? dayInName(last.file_name), importedAt: last.imported_at },
        ...{ isWithVat: last.is_with_vat === 1, fileHash: last.file_hash, symbolicE4: symbolic },
        looseTexts: textsOf(last.checked),
        products: products.filter(({ supplierId }) => supplierId === id).map(({ product }) => product),
      },
    ]),
  );
};

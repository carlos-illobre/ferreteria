// RF-LP-07 ADR-0067 §4 §8: what each supplier has in force, for the process apart to compare the new list with.
import type { Kysely } from "kysely";
import { readParams } from "@backend/app/readParams";
import type { Database } from "@backend/db/schema";
import { dayInName } from "./dayInName";
import type { InForce, InForceProduct } from "./settle/inForce";

type Listed = InForceProduct & { supplierId: string };

// The newest import of each supplier, by its name.
const lastImports = async (db: Kysely<Database>) => {
  const rows = await db
    .selectFrom("list_import")
    .innerJoin("supplier", "supplier.id", "list_import.supplier_id")
    .select(["supplier.id", "supplier.name", "file_name", "imported_at", "is_with_vat"])
    .select(["file_hash", "list_day"])
    .orderBy("imported_at")
    .orderBy("list_import.id")
    .execute();
  return new Map(rows.map((row) => [row.id, row]));
};

const listedProducts = async (db: Kysely<Database>): Promise<Listed[]> => {
  const rows = await db
    .selectFrom("product")
    .select(["supplier_id", "code", "name", "brand", "list_price_e4", "supplier_price_e4"])
    .select(["vat_rate_e2", "is_vat_general", "list_sheet", "list_row"])
    .where("code", "is not", null)
    .where("list_price_e4", "is not", null)
    .where("status", "!=", "discontinued")
    .$narrowType<{ code: string; list_price_e4: number }>()
    .execute();
  return rows.map((row) => ({
    ...{ supplierId: row.supplier_id, code: row.code, name: row.name, brand: row.brand },
    ...{ priceE4: row.list_price_e4, suggestedE4: row.supplier_price_e4 },
    vatRateE2: row.is_vat_general ? null : row.vat_rate_e2,
    ...{ sheet: row.list_sheet, row: row.list_row },
  }));
};

export const inForceLists = async (db: Kysely<Database>): Promise<Record<string, InForce>> => {
  const [imports, products, { symbolic }] = [
    await lastImports(db),
    await listedProducts(db),
    await readParams(db),
  ];
  const own = new Map<string, InForceProduct[]>([...imports.keys()].map((id) => [id, []]));
  for (const { supplierId, ...product } of products) own.get(supplierId)?.push(product);
  return Object.fromEntries(
    [...imports].map(([id, last]) => [
      last.name,
      {
        ...{ day: last.list_day ?? dayInName(last.file_name), importedAt: last.imported_at },
        ...{ isWithVat: last.is_with_vat === 1, fileHash: last.file_hash, symbolicE4: symbolic },
        products: own.get(id) ?? [],
      },
    ]),
  );
};

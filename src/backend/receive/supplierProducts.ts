// ADR-0034 §4: the products a supplier's delivery note can bring: its list's and the provisional ones not linked
// yet, each with its barcodes.
import type { Kysely } from "kysely";
import { chosenUnit } from "@backend/app/chosenUnit";
import type { Database } from "@backend/db/schema";
import type { SupplierProduct } from "./productMatch";

export const supplierProducts = async (
  db: Kysely<Database>,
  supplierId: string,
): Promise<SupplierProduct[]> => {
  const products = await db
    .selectFrom("product")
    .select(["id", "code", "name", "brand", "presentation", "status"])
    .select(["search_text as searchText", "units_per_pack as unitsPerPack"])
    .select(["unit", "unit_content_milli"])
    .where("supplier_id", "=", supplierId)
    .where("linked_product_id", "is", null)
    .orderBy("name")
    .execute();
  const barcodes = await db
    .selectFrom("product_barcode")
    .innerJoin("product", "product.id", "product_barcode.product_id")
    .select(["product_barcode.product_id", "product_barcode.code"])
    .where("product.supplier_id", "=", supplierId)
    .where("product_barcode.is_removed", "=", 0)
    .execute();
  return products.map(({ status, unit, unit_content_milli, ...product }) => ({
    ...product,
    soldBy: chosenUnit({ unit, unit_content_milli }),
    isDiscontinued: status === "discontinued",
    barcodes: barcodes.filter((barcode) => barcode.product_id === product.id).map(({ code }) => code),
  }));
};

// Suppliers, products and their barcodes (CU-04, CU-06, RF-LP-07, RF-LP-09, RF-VE-10, ADR-0029 §2). Products
// are never deleted: a list without them marks them discontinued.
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

const createProduct = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("product")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("supplier_id", "text", (column) => column.notNull().references("supplier.id"))
    .addColumn("code", "text")
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("brand", "text")
    .addColumn("presentation", "text")
    .addColumn("search_text", "text", (column) => column.notNull())
    .addColumn("units_per_pack", "integer")
    .addColumn("list_price_e4", "integer")
    .addColumn("is_list_with_vat", "integer", (column) => column.notNull())
    .addColumn("vat_rate_e2", "integer", (column) => column.notNull())
    .addColumn("supplier_price_e4", "integer")
    .addColumn("quantity_note", "text")
    .addColumn("offer_price_e4", "integer")
    .addColumn("offer_until_day", "text")
    .addColumn("unit", "text")
    .addColumn("sale_step_milli", "integer")
    .addColumn("status", "text", (column) => column.notNull())
    .addColumn("stock_milli", "integer", (column) => column.notNull())
    .addColumn("is_counted", "integer", (column) => column.notNull())
    .addColumn("location", "text")
    .addColumn("min_stock_milli", "integer")
    .addColumn("last_markup_e2", "integer")
    .addColumn("photo_hash", "text")
    .addColumn("thumb_hash", "text")
    .addColumn("list_sheet", "text")
    .addColumn("linked_product_id", "text", (column) => column.references("product.id"))
    .addColumn("catalog_version", "integer", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
};

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("supplier")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("name", "text", (column) => column.notNull().unique())
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await createProduct(db);
  // A supplier's code names one product; provisional products have none.
  await db.schema
    .createIndex("product_supplier_code")
    .on("product")
    .columns(["supplier_id", "code"])
    .unique()
    .execute();
  await db.schema.createIndex("product_catalog_version").on("product").column("catalog_version").execute();
  await db.schema
    .createTable("product_barcode")
    .addColumn("code", "text", (column) => column.notNull())
    .addColumn("product_id", "text", (column) => column.notNull().references("product.id"))
    .addColumn("is_from_list", "integer", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("product_barcode_pk", ["code", "product_id"])
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createIndex("product_barcode_product_id")
    .on("product_barcode")
    .column("product_id")
    .execute();
};

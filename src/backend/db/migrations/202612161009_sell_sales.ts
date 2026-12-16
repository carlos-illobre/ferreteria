// Sales with their lines (CU-09, RF-VE-02..07, RF-PR-05..06), each line with the unit cost when it was sold
// (ADR-0039 §2), and the manual prices with who typed them (RF-PR-10, ADR-0023 §6). By business day for the
// reports (ADR-0039 §3).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

const createSaleLine = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("sale_line")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("sale_id", "text", (column) => column.notNull().references("sale.id"))
    .addColumn("position", "integer", (column) => column.notNull())
    .addColumn("product_id", "text", (column) => column.notNull().references("product.id"))
    .addColumn("quantity_milli", "integer", (column) => column.notNull())
    .addColumn("unit_price_e4", "integer", (column) => column.notNull())
    .addColumn("unit_cost_e4", "integer", (column) => column.notNull())
    .addColumn("markup_e2", "integer")
    .addColumn("is_manual_price", "integer", (column) => column.notNull())
    .addColumn("supplier_discount_e2", "integer")
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("sale_line_sale_id").on("sale_line").column("sale_id").execute();
  await db.schema.createIndex("sale_line_product_id").on("sale_line").column("product_id").execute();
};

export const up = async (db: Kysely<unknown>): Promise<void> => {
  await db.schema
    .createTable("sale")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("sold_at", "text")
    .addColumn("day", "text", (column) => column.notNull())
    .addColumn("is_paper", "integer", (column) => column.notNull())
    .addColumn("payment_method", "text", (column) => column.notNull())
    .addColumn("invoice_type", "text", (column) => column.notNull())
    .addColumn("customer_id", "text", (column) => column.references("customer.id"))
    .addColumn("surcharge_e2", "integer", (column) => column.notNull())
    .addColumn("total_cents", "integer", (column) => column.notNull())
    .addColumn("voided_at", "text")
    .addColumn("void_reason", "text")
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("sale_day").on("sale").column("day").execute();
  await db.schema.createIndex("sale_customer_id").on("sale").column("customer_id").execute();
  await createSaleLine(db);
  await db.schema
    .createTable("manual_price")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("product_id", "text", (column) => column.notNull().references("product.id"))
    .addColumn("sale_id", "text", (column) => column.notNull().references("sale.id"))
    .addColumn("price_e4", "integer", (column) => column.notNull())
    .addColumn("user_id", "text", (column) => column.notNull().references("authorized_user.id"))
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema.createIndex("manual_price_product_id").on("manual_price").column("product_id").execute();
};

// Parameters changed in Administración (RF-CF-02..04), the categories of fixed costs with the initial ones
// (RF-RE-03) and the counters of the correlative numbers and the catalog version (ADR-0022 §5, ADR-0029 §2).
import type { Kysely } from "kysely";
import { strictTable } from "../dialect";

interface Seeded {
  fixed_cost_category: { name: string; position: number };
  counter: { name: string; value: number };
}

const categories = ["Alquiler", "Sueldos", "Servicios", "Impuestos", "Otros"];

export const up = async (db: Kysely<Seeded>): Promise<void> => {
  await db.schema
    .createTable("param")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("value_e4", "integer", (column) => column.notNull())
    .addColumn("updated_at", "text", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("fixed_cost_category")
    .addColumn("name", "text", (column) => column.primaryKey())
    .addColumn("position", "integer", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db.schema
    .createTable("counter")
    .addColumn("name", "text", (column) => column.primaryKey())
    .addColumn("value", "integer", (column) => column.notNull())
    .modifyEnd(strictTable())
    .execute();
  await db
    .insertInto("fixed_cost_category")
    .values(categories.map((name, position) => ({ name, position })))
    .execute();
  await db
    .insertInto("counter")
    .values([
      { name: "catalog", value: 0 },
      { name: "order", value: 0 },
    ])
    .execute();
};

// The tables of process diagrams (ADR-0051 §5, RF-PN-07, RF-PN-15): the current diagrams and their earlier versions.
// Text and integer columns only, no foreign key (the users are the host's); the host's tableEnd makes them strict
// where the engine needs it. ifNotExists: a host that already made them keeps them.
import type { Expression, Kysely } from "kysely";

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("bpmn_diagram")
    .ifNotExists()
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("name_key", "text", (column) => column.notNull().unique())
    .addColumn("description", "text", (column) => column.notNull())
    .addColumn("xml", "text", (column) => column.notNull())
    .addColumn("xml_bytes", "integer", (column) => column.notNull())
    .addColumn("xml_sha256", "text", (column) => column.notNull())
    .addColumn("elements", "integer", (column) => column.notNull())
    .addColumn("version", "integer", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .addColumn("updated_at", "text", (column) => column.notNull())
    .addColumn("updated_by", "text", (column) => column.notNull())
    .modifyEnd(tableEnd)
    .execute();
  await db.schema
    .createTable("bpmn_diagram_version")
    .ifNotExists()
    .addColumn("diagram_id", "text", (column) => column.notNull())
    .addColumn("version", "integer", (column) => column.notNull())
    .addColumn("xml", "text", (column) => column.notNull())
    .addColumn("xml_bytes", "integer", (column) => column.notNull())
    .addColumn("saved_at", "text", (column) => column.notNull())
    .addColumn("saved_by", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("bpmn_diagram_version_pk", ["diagram_id", "version"])
    .modifyEnd(tableEnd)
    .execute();
};

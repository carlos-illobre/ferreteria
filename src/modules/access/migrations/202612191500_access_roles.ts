// The tables of roles and permissions (ADR-0047 §2): the roles, the permissions each one stores and the roles of
// each user. Text and integer columns only; the host's tableEnd makes them strict where the engine needs it.
import type { Expression, Kysely } from "kysely";

export const up = async (db: Kysely<unknown>, tableEnd: Expression<unknown>): Promise<void> => {
  await db.schema
    .createTable("role")
    .addColumn("id", "text", (column) => column.primaryKey())
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("name_key", "text", (column) => column.notNull().unique())
    .addColumn("description", "text", (column) => column.notNull())
    .addColumn("version", "integer", (column) => column.notNull())
    .addColumn("created_at", "text", (column) => column.notNull())
    .modifyEnd(tableEnd)
    .execute();
  await db.schema
    .createTable("role_permission")
    .addColumn("role_id", "text", (column) => column.notNull().references("role.id"))
    .addColumn("permission", "text", (column) => column.notNull())
    .addPrimaryKeyConstraint("role_permission_pk", ["role_id", "permission"])
    .modifyEnd(tableEnd)
    .execute();
  // The primary key starts with user_id: it is the index that reads a user's permissions on every request.
  await db.schema
    .createTable("user_role")
    .addColumn("user_id", "text", (column) => column.notNull())
    .addColumn("role_id", "text", (column) => column.notNull().references("role.id"))
    .addPrimaryKeyConstraint("user_role_pk", ["user_id", "role_id"])
    .modifyEnd(tableEnd)
    .execute();
  await db.schema.createIndex("user_role_role_id").on("user_role").column("role_id").execute();
};

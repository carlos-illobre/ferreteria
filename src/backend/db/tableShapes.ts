// Tests only (RF-RS-09, migration 202612311400): what the payslips' tables hold, and what they are made of: columns, keys, indexes and foreign keys.
import { type Kysely, sql } from "kysely";
import type { Database } from "./schema";

const tables = [
  "payslip_business",
  "payslip_employee",
  "payslip_receipt",
  "payslip_phone",
  "payslip_link",
] as const;
const rebuilt = tables.slice(1);

export const rowsIn = async (db: Kysely<Database>): Promise<Record<string, unknown[]>> =>
  Object.fromEntries(
    await Promise.all(
      tables.map(async (t) => [t, await db.selectFrom(t).selectAll().orderBy("id").execute()]),
    ),
  );

const pragma = async (db: Kysely<Database>, text: string): Promise<Record<string, unknown>[]> =>
  (await sql.raw<Record<string, unknown>>(`pragma ${text}`).execute(db)).rows;
export const shapeOf = async (
  db: Kysely<Database>,
): Promise<{ shape: Record<string, unknown>; rest: unknown[] }> => {
  const shape: Record<string, unknown> = {};
  for (const table of rebuilt) {
    const indexes = [];
    for (const { name: index, unique, origin, partial } of await pragma(db, `index_list(${table})`))
      indexes.push(
        JSON.stringify([
          (await pragma(db, `index_info(${String(index)})`)).map((c) => c.name),
          unique,
          origin,
          partial,
          origin === "c" ? index : "",
        ]),
      );
    shape[table] = {
      columns: await pragma(db, `table_info(${table})`),
      foreign: (await pragma(db, `foreign_key_list(${table})`))
        .map((f) => JSON.stringify([f.table, f.from, f.to, f.on_delete, f.on_update]))
        .sort(),
      strict: (await pragma(db, `table_list(${table})`)).map((t) => t.strict),
      indexes: indexes.sort(),
    };
  }
  const rest = await sql<{
    sql: string;
  }>`select type, name, sql from sqlite_master where name like '%_copy%' or sql like '%_copy%' or type in ('trigger')`.execute(
    db,
  );
  return { shape, rest: rest.rows };
};

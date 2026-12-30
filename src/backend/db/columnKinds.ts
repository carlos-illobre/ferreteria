// For the table tests (ADR-0022 §6): each column's kind as the hand-written types say it and as a freshly
// migrated database has it, so a type and its migration cannot drift apart.
import type { SelectType } from "kysely";
import { openDatabase } from "./dialect";
import { migrate } from "./migrate";
import { migrationFiles } from "./migrationFiles";

type Kind<Value> = [NonNullable<SelectType<Value>>] extends [number] ? "integer" : "text";

// What each column of some tables must be («integer», «text», «text null»…), derived from their types.
export type ColumnKinds<Tables> = {
  [Table in keyof Tables]: {
    [Column in keyof Tables[Table]]-?: null extends Tables[Table][Column]
      ? `${Kind<Tables[Table][Column]>} null`
      : Kind<Tables[Table][Column]>;
  };
};

// The columns of these tables after every migration ran on an empty database.
export const columnKinds = async (names: string[]): Promise<Record<string, Record<string, string>>> => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  const tables = (await db.introspection.getTables()).filter(({ name }) => names.includes(name));
  await db.destroy();
  return Object.fromEntries(
    tables.map((table) => [
      table.name,
      Object.fromEntries(
        table.columns.map((column) => [
          column.name,
          `${column.dataType.toLowerCase()}${column.isNullable ? " null" : ""}`,
        ]),
      ),
    ]),
  );
};

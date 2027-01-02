// RF-LP-07 ADR-0067 §4 §5: what a supplier has in force, to compare a new list with: its prices by code and its last import.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { dayInName } from "./dayInName";
import type { ParsedList } from "./parsedList";

export interface ListInForce {
  supplierId: string;
  // The list price of each code, in ten-thousandths.
  prices: Map<string, number>;
  // The day its file says, if it says one.
  day: string | null;
  // null: imported before this was kept.
  fileHash: string | null;
}

export const listInForce = async (db: Kysely<Database>, supplier: string): Promise<ListInForce | null> => {
  const last = await db
    .selectFrom("supplier")
    .innerJoin("list_import", "list_import.supplier_id", "supplier.id")
    .select(["supplier.id", "list_import.file_name", "list_import.list_day", "list_import.file_hash"])
    .where("supplier.name", "=", supplier)
    .orderBy("list_import.imported_at", "desc")
    .orderBy("list_import.id", "desc")
    .executeTakeFirst();
  if (!last) return null;
  const rows = await db
    .selectFrom("product")
    .select(["code", "list_price_e4"])
    .where("supplier_id", "=", last.id)
    .where("code", "is not", null)
    .where("status", "!=", "discontinued")
    .$narrowType<{ code: string; list_price_e4: number }>()
    .execute();
  return {
    supplierId: last.id,
    prices: new Map(rows.map(({ code, list_price_e4 }) => [code, list_price_e4])),
    day: last.list_day ?? dayInName(last.file_name),
    fileHash: last.file_hash,
  };
};

// How many of the codes in force the new list has.
export const keptCodes = ({ prices }: ListInForce, list: ParsedList): number =>
  new Set(list.products.flatMap(({ code }) => (prices.has(code) ? [code] : []))).size;

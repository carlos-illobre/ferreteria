// CU-03: what the anomalies' data names and the screen shows by name: the products (and the suggested one of a
// provisional product, RF-CO-08) and the parser asked for each sheet (RF-LP-02).
import type { Kysely } from "kysely";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import type { ParserRequest } from "@shared/lists/types";
import type { ProductFacts } from "./anomalyLook";

export interface FactsLookup {
  products: Map<string, ProductFacts>;
  requests: Map<string, ParserRequest>;
}

// The ids the data name in a field (productId, suggestedId, sheetId), once each.
const idsOf = (datas: unknown[], fields: string[]): string[] => {
  const values = datas.flatMap((data) =>
    typeof data === "object" && data !== null
      ? fields.map((field) => (data as Record<string, unknown>)[field])
      : [],
  );
  return [...new Set(values.filter((value): value is string => typeof value === "string"))];
};

const productsOf = async (db: Kysely<Database>, ids: string[]): Promise<Map<string, ProductFacts>> => {
  if (!ids.length) return new Map();
  const rows = await db
    .selectFrom("product")
    .innerJoin("supplier", "supplier.id", "product.supplier_id")
    .select(["product.id", "product.name", "product.unit", "product.code", "supplier.name as supplier"])
    .select("product.unit_content_milli")
    .where("product.id", "in", ids)
    .execute();
  // The unit its list gives: one chosen by a person came after (RF-VE-18), and what is newer says its own.
  return new Map(
    rows.map(({ id, unit_content_milli, unit, ...facts }) => [
      id,
      { ...facts, unit: unit_content_milli === null ? unit : null },
    ]),
  );
};

const requestsOf = async (db: Kysely<Database>, ids: string[]): Promise<Map<string, ParserRequest>> => {
  if (!ids.length) return new Map();
  const rows = await db
    .selectFrom("supplier_sheet")
    .select(["id", "parser_requested_at", "parser_request_state"])
    .where("id", "in", ids)
    .execute();
  return new Map(
    rows.flatMap(({ id, parser_requested_at: at, parser_request_state: state }) =>
      at && state ? [[id, { on: dayMonth(businessDay(new Date(at))), state }] as const] : [],
    ),
  );
};

export const anomalyFacts = async (db: Kysely<Database>, datas: unknown[]): Promise<FactsLookup> => ({
  products: await productsOf(db, idsOf(datas, ["productId", "suggestedId"])),
  requests: await requestsOf(db, idsOf(datas, ["sheetId"])),
});

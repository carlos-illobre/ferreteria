// GET /api/count/count (CU-11, RF-IN-10, RF-IN-13, RF-VE-07, RF-AN-02, RF-AN-03): what Inventario shows besides the rows the
// device keeps: places and facts of the products, what was counted today, what to count next and the progress.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { countedProducts } from "@backend/app/countedProducts";
import { readParams } from "@backend/app/readParams";
import { shopClock } from "@backend/app/shopClock";
import { unitOfRow } from "@backend/app/unitOfRow";
import type { Database } from "@backend/db/schema";
import type { StockPlace } from "@shared/catalog/types";
import type { CountedToday, CountScreenData, CountSuggestion } from "@shared/count/types";
import { addDays } from "@modules/es-ar/shared/addDays";
import { productUnits } from "@shared/sell/productUnits";
import { countFacts, countPlaces } from "./countFacts";
import { countProgress } from "@backend/app/countProgress";
import { countSales, type ProductSales } from "@backend/app/countSales";

type Db = Kysely<Database>;

// RF-IN-13: how many suggestions the screen lists.
const SUGGESTED = 3;

// «Contados hoy», newest first: each product once, with its last count (one counted again was corrected).
const countedToday = async (db: Db, today: string): Promise<CountedToday[]> => {
  const rows = await db
    .selectFrom("stock_movement")
    .innerJoin("product", "product.id", "stock_movement.product_id")
    .select(["product_id", "stock_after_milli", "stock_movement.created_at"])
    .select(["stock_movement.unit", "stock_movement.unit_content_milli"])
    .select(["product.unit as unit_now", "product.unit_content_milli as content_now"])
    .where("kind", "=", "count")
    .where("day", "=", today)
    .orderBy("stock_movement.created_at", "desc")
    .orderBy("stock_movement.id", "desc")
    .execute();
  const isLast = ({ product_id }: (typeof rows)[number], at: number): boolean =>
    rows.findIndex((row) => row.product_id === product_id) === at;
  return rows.filter(isLast).map((row) => ({
    productId: row.product_id,
    // In its unit of now (RF-VE-18).
    quantity:
      (row.stock_after_milli *
        productUnits(
          unitOfRow(row),
          unitOfRow({ unit: row.unit_now, unit_content_milli: row.content_now }),
        )) /
      1000,
    time: shopClock(new Date(row.created_at)),
  }));
};

// «Pasillo 4 · Estante A» → «Pasillo 4».
const areaOf = (place: StockPlace | undefined): string | null => place?.location?.split(" · ")[0] ?? null;

const suggestionOf = (
  productId: string,
  sales: Map<string, ProductSales>,
  places: Record<string, StockPlace>,
): CountSuggestion => ({
  productId,
  area: areaOf(places[productId]),
  sales: sales.get(productId)?.sales ?? 0,
});

// RF-IN-13: the best sellers not counted yet, with the part of the shop they are in («Pasillo 4 · Estante A»).
const suggestionsOf = (
  uncounted: string[],
  sales: Map<string, ProductSales>,
  places: Record<string, StockPlace>,
): CountSuggestion[] =>
  uncounted
    .filter((productId) => sales.has(productId))
    .map((productId) => suggestionOf(productId, sales, places))
    .sort((a, b) => b.sales - a.sales);

// RF-AN-02: «Volver a contar» from Anomalías puts the product first until a count after it was asked.
const recounts = async (db: Db): Promise<string[]> => {
  const rows = await db
    .selectFrom("recount")
    .select("product_id")
    .where(({ not, exists, selectFrom }) =>
      not(
        exists(
          selectFrom("stock_movement")
            .select("stock_movement.id")
            .where("stock_movement.kind", "=", "count")
            .whereRef("stock_movement.product_id", "=", "recount.product_id")
            .whereRef("stock_movement.created_at", ">", "recount.asked_at"),
        ),
      ),
    )
    .orderBy("asked_at", "desc")
    .execute();
  return rows.map((row) => row.product_id);
};

const notCounted = async (db: Db): Promise<string[]> => {
  const rows = await db
    .selectFrom("product")
    .select("id")
    .where("is_counted", "=", 0)
    .where("status", "!=", "discontinued")
    .where("linked_product_id", "is", null)
    .orderBy("id")
    .execute();
  return rows.map(({ id }) => id);
};

export const countScreen = async (db: Db, now: Date): Promise<CountScreenData> => {
  const params = await readParams(db);
  const days = params.days / 10_000;
  const today = businessDay(now);
  const sales = await countSales(db, addDays(today, 1 - days));
  const places = await countPlaces(db);
  const asked = await recounts(db);
  const uncounted = (await notCounted(db)).filter((id) => !asked.includes(id));
  return {
    places,
    facts: await countFacts(db, sales, now),
    today: await countedToday(db, today),
    suggestions: [
      ...asked.map((productId) => suggestionOf(productId, sales, places)),
      ...suggestionsOf(uncounted, sales, places),
    ].slice(0, SUGGESTED),
    progress: countProgress(days, await countedProducts(db), sales),
    unitSteps: { m: params.step0 / 10_000, kg: params.step1 / 10_000, l: params.step2 / 10_000 },
    countDiff: params.countDiff / 10_000,
  };
};

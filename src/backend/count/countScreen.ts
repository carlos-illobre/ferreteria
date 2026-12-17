// GET /api/count/count (CU-11, RF-IN-10, RF-IN-13, RF-VE-07, RF-AN-03): what Inventario shows besides the rows the
// device keeps: places and facts of the products, what was counted today, what to count next and the progress.
import type { Kysely } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { catalogRows } from "@backend/app/catalogRows";
import { readParams } from "@backend/app/readParams";
import { shopClock } from "@backend/app/shopClock";
import type { Database } from "@backend/db/schema";
import type { StockPlace } from "@shared/catalog/types";
import type { CountedToday, CountScreenData, CountSuggestion } from "@shared/count/types";
import { addDays } from "@shared/dates/addDays";
import { countFacts, countPlaces } from "./countFacts";
import { countProgress } from "./countProgress";
import { countSales, type ProductSales } from "./countSales";

type Db = Kysely<Database>;

// RF-IN-13: how many suggestions the screen lists.
const SUGGESTED = 3;

// «Contados hoy», newest first.
const countedToday = async (db: Db, today: string): Promise<CountedToday[]> => {
  const rows = await db
    .selectFrom("stock_movement")
    .select(["product_id", "stock_after_milli", "created_at"])
    .where("kind", "=", "count")
    .where("day", "=", today)
    .orderBy("created_at", "desc")
    .orderBy("id", "desc")
    .execute();
  return rows.map((row) => ({
    productId: row.product_id,
    quantity: row.stock_after_milli / 1000,
    time: shopClock(new Date(row.created_at)),
  }));
};

// RF-IN-13: the best sellers not counted yet, with the part of the shop they are in («Pasillo 4 · Estante A»).
const suggestionsOf = (
  uncounted: string[],
  sales: Map<string, ProductSales>,
  places: Record<string, StockPlace>,
): CountSuggestion[] =>
  uncounted
    .flatMap((productId) => {
      const sold = sales.get(productId);
      const area = places[productId]?.location?.split(" · ")[0] ?? null;
      return sold ? [{ productId, area, sales: sold.sales }] : [];
    })
    .sort((a, b) => b.sales - a.sales)
    .slice(0, SUGGESTED);

export const countScreen = async (db: Db, now: Date): Promise<CountScreenData> => {
  const params = await readParams(db);
  const days = params.days / 10_000;
  const today = businessDay(now);
  const sales = await countSales(db, addDays(today, 1 - days));
  const { rows } = await catalogRows(db, 0);
  const places = await countPlaces(db);
  const uncounted = rows.filter((row) => !row.isCounted && row.status !== "discontinued").map(({ id }) => id);
  return {
    places,
    facts: await countFacts(db, sales, now),
    today: await countedToday(db, today),
    suggestions: suggestionsOf(uncounted, sales, places),
    progress: countProgress(days, rows, sales),
    unitSteps: { m: params.step0 / 10_000, kg: params.step1 / 10_000, l: params.step2 / 10_000 },
    countDiff: params.countDiff / 10_000,
  };
};

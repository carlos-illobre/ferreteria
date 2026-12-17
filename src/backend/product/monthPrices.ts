// RF-LP-07, CU-07: the supplier's list price without VAT at the end of each of the last twelve months, oldest
// first, from the product's price changes. Only the months since it came in: before that it had no price. The
// last month is today's list.
import type { Kysely, Selectable } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import type { MonthPrice } from "@shared/catalog/types";

// Three letters per month, as the bars say them.
const NAMES = "EneFebMarAbrMayJunJulAgoSepOctNovDic";

type PricedProduct = Pick<Selectable<Database["product"]>, "id" | "list_price_e4" | "created_at">;

// A change of the list price, by the month («2026-11») of the import that brought it.
interface PriceChange {
  month: string;
  before: number | null;
  now: number | null;
}

// The twelve months up to this one: «2026-01» … «2026-12».
const lastYear = (thisMonth: string): string[] => {
  const months = Number(thisMonth.slice(0, 4)) * 12 + Number(thisMonth.slice(5, 7)) - 1;
  return Array.from({ length: 12 }, (_, index) => {
    const month = months - 11 + index;
    return `${Math.floor(month / 12)}-${String((month % 12) + 1).padStart(2, "0")}`;
  });
};

const changesOf = async (db: Kysely<Database>, productId: string): Promise<PriceChange[]> => {
  const rows = await db
    .selectFrom("list_price_change as change")
    .innerJoin("list_import", "list_import.id", "change.import_id")
    .select(["list_import.day", "change.before_e4", "change.now_e4"])
    .where("change.product_id", "=", productId)
    .orderBy("list_import.imported_at")
    .execute();
  return rows.map(({ day, before_e4, now_e4 }) => ({
    month: day.slice(0, 7),
    before: before_e4,
    now: now_e4,
  }));
};

// The price in force at the end of a month: the last one a list brought by then, else the one before the
// first change; null when it had none yet. A list without the product (now null) leaves its price as it was.
const priceAt = (changes: PriceChange[], month: string): number | null => {
  const last = changes.filter((change) => change.month <= month && change.now !== null).at(-1);
  return last ? last.now : (changes[0]?.before ?? null);
};

const nameOf = (month: string): string => {
  const index = Number(month.slice(5, 7)) - 1;
  return NAMES.slice(index * 3, index * 3 + 3);
};

export const monthPrices = async (
  db: Kysely<Database>,
  product: PricedProduct,
  now: Date,
): Promise<MonthPrice[]> => {
  // RF-PR-08: a provisional product read without a price has no list price to follow.
  const today = product.list_price_e4;
  if (today === null) return [];
  const changes = await changesOf(db, product.id);
  const since = businessDay(new Date(product.created_at)).slice(0, 7);
  const months = lastYear(businessDay(now).slice(0, 7));
  const priceOn = (month: string): number | null =>
    priceAt(changes, month) ?? (month >= since ? today : null);
  return months.flatMap((month, index) => {
    const price = index === months.length - 1 ? today : priceOn(month);
    return price === null ? [] : [{ month: nameOf(month), price: price / 10_000 }];
  });
};

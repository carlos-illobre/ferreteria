// CU-07, CU-08, RF-VE-10, RF-PR-05, RF-PR-08, RF-PR-10, P-03: what a product's own screen gathers from other
// tables: when its list came in, its barcodes, the discount of its last order, when it was last counted and its
// last manual price with who typed it.
import type { Kysely, Selectable } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { shopClock } from "@backend/app/shopClock";
import type { Database } from "@backend/db/schema";
import type { ProductBarcode } from "@shared/catalog/types";
import { dayMonth } from "@shared/dates/dayMonth";
import type { ManualPriceRecord } from "@shared/sell/types";

type Db = Kysely<Database>;
type ProductRow = Selectable<Database["product"]>;

export interface FileFacts {
  // When the supplier's list in force came in; the product's own arrival without one (RF-LP-18).
  listedAt: string;
  // The list's first, then the one associated (RF-VE-10), as the screen lists them.
  barcodes: ProductBarcode[];
  lastOrderDiscountE2: number | null;
  // «05/12, 10:12»; null while never counted.
  countedAt: string | null;
  lastManualPrice: ManualPriceRecord | null;
}

const listedAtOf = async (db: Db, product: ProductRow): Promise<string> => {
  const sheet = await db
    .selectFrom("supplier_sheet")
    .select("imported_at")
    .where("supplier_id", "=", product.supplier_id)
    .where("state", "=", "current")
    .executeTakeFirst();
  return sheet?.imported_at ?? product.created_at;
};

const barcodesOf = async (db: Db, productId: string): Promise<ProductBarcode[]> => {
  const rows = await db
    .selectFrom("product_barcode")
    .select(["code", "is_from_list"])
    .where("product_id", "=", productId)
    .orderBy("is_from_list", "desc")
    .orderBy("created_at")
    .orderBy("code")
    .execute();
  return rows.map(({ code, is_from_list }) => ({ code, isFromList: is_from_list === 1 }));
};

// RF-PR-08: the discount of the last order sent with the product (its line's, or the order's).
const lastOrderDiscountOf = async (db: Db, productId: string): Promise<number | null> => {
  const line = await db
    .selectFrom("purchase_order_line as line")
    .innerJoin("purchase_order as purchase", "purchase.id", "line.order_id")
    .select(["line.discount_e2 as line_e2", "purchase.discount_e2 as order_e2"])
    .where("line.product_id", "=", productId)
    .where("purchase.status", "in", ["sent", "partial", "received"])
    .orderBy("purchase.sent_day", "desc")
    .orderBy("purchase.created_at", "desc")
    .executeTakeFirst();
  return line ? (line.line_e2 ?? line.order_e2) : null;
};

const shopTime = (at: string): string => `${dayMonth(businessDay(new Date(at)))}, ${shopClock(new Date(at))}`;

const countedAtOf = async (db: Db, productId: string): Promise<string | null> => {
  const count = await db
    .selectFrom("stock_movement")
    .select("created_at")
    .where("product_id", "=", productId)
    .where("kind", "=", "count")
    .orderBy("created_at", "desc")
    .executeTakeFirst();
  return count ? shopTime(count.created_at) : null;
};

// RF-PR-05, RF-PR-10: the last price typed by hand in a sale, its day and who typed it.
const lastManualPriceOf = async (db: Db, productId: string): Promise<ManualPriceRecord | null> => {
  const manual = await db
    .selectFrom("manual_price")
    .innerJoin("authorized_user", "authorized_user.id", "manual_price.user_id")
    .select(["manual_price.price_e4", "manual_price.created_at", "authorized_user.email"])
    .where("manual_price.product_id", "=", productId)
    .orderBy("manual_price.created_at", "desc")
    .executeTakeFirst();
  if (!manual) return null;
  const date = dayMonth(businessDay(new Date(manual.created_at)));
  return { price: manual.price_e4 / 10_000, date, by: manual.email };
};

export const fileFacts = async (db: Db, product: ProductRow): Promise<FileFacts> => {
  const [listedAt, barcodes, lastOrderDiscountE2, countedAt, lastManualPrice] = await Promise.all([
    listedAtOf(db, product),
    barcodesOf(db, product.id),
    lastOrderDiscountOf(db, product.id),
    countedAtOf(db, product.id),
    lastManualPriceOf(db, product.id),
  ]);
  return { listedAt, barcodes, lastOrderDiscountE2, countedAt, lastManualPrice };
};

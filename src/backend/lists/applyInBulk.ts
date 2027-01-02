// CU-04 step 4, RF-LP-07, RF-LP-11, RF-LP-21: what applying a list writes by hundreds: the products it adds, the ones no longer in it, the ones
// that keep their price of before and the barcodes. And the work itself, which applyList fills.
import type { Insertable, Selectable, Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import type { ListFields, ListTerms } from "./listProductRow";

export type Existing = Pick<Selectable<Database["product"]>, "id" | "status"> & ListFields & { code: string };

// A list price that changed: before null, new in this list; now null, no longer in it (RF-LP-07).
export interface ListChange {
  productId: string;
  beforeE4: number | null;
  nowE4: number | null;
}

export interface AppliedList {
  changes: ListChange[];
  // The change of each product in both lists, in hundredths of a percent; unchanged ones count as 0.
  stayedChangesE2: number[];
  // RF-LP-06: the VAT rate each product had until this list, and whether it was the general one, if either changed.
  vatRates: { productId: string; beforeE2: number; wasGeneral: 0 | 1 }[];
  // The catalog version it raised; null when no product row changed.
  version: number | null;
}

export interface Applying {
  trx: Transaction<Database>;
  supplierId: string;
  terms: ListTerms;
  now: Date;
  applied: AppliedList;
  touched: string[];
  added: Insertable<Database["product"]>[];
}

const chunk = 500;

export const discontinue = async (applying: Applying, missing: Existing[]): Promise<void> => {
  const gone = missing.filter(({ status }) => status !== "discontinued");
  const ids = gone.map(({ id }) => id);
  for (const each of gone)
    applying.applied.changes.push({ productId: each.id, beforeE4: each.list_price_e4, nowE4: null });
  for (let at = 0; at < ids.length; at += chunk)
    await applying.trx
      .updateTable("product")
      .set({ status: "discontinued" })
      .where("id", "in", ids.slice(at, at + chunk))
      .execute();
  applying.touched.push(...ids);
};

// RF-LP-11: the barcodes the list brings; one already known stays as it was, also one taken
// off the product by hand (RF-VE-10).
export const addBarcodes = async (
  applying: Applying,
  rows: { code: string; product_id: string }[],
): Promise<void> => {
  const created_at = applying.now.toISOString();
  for (let at = 0; at < rows.length; at += chunk) {
    const values = rows
      .slice(at, at + chunk)
      .map((row) => ({ ...row, is_from_list: 1 as const, created_at }));
    await applying.trx
      .insertInto("product_barcode")
      .values(values)
      .onConflict((conflict) => conflict.doNothing())
      .execute();
  }
};

// RF-LP-21: in the list, but nobody could say its price for sure: it stays as it was, and says so.
export const keepPrices = async (applying: Applying, kept: Existing[]): Promise<void> => {
  const ids = kept.filter(({ is_price_kept }) => !is_price_kept).map(({ id }) => id);
  for (let at = 0; at < ids.length; at += chunk)
    await applying.trx
      .updateTable("product")
      .set({ is_price_kept: 1 })
      .where("id", "in", ids.slice(at, at + chunk))
      .execute();
  applying.touched.push(...ids);
};

// The new ones, queued while the list was read.
export const addProducts = async ({ trx, added }: Applying): Promise<void> => {
  for (let at = 0; at < added.length; at += chunk)
    await trx
      .insertInto("product")
      .values(added.slice(at, at + chunk))
      .execute();
};

// CU-04 step 4, RF-LP-07, RF-LP-09, RF-LP-14: a supplier's new list replaces the one in force. Each product is
// found by the supplier's code, also without the zeros a program lost in front of it: changed ones are updated, new ones added, the
// ones no longer in it are marked discontinued (never deleted), and the ones nobody could say the price of (kept) stay as they were. Returns each list price that changed, for the history, and the products the
// devices must download again (ADR-0029 §2).
import type { Insertable, Selectable, Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { newId } from "@backend/app/newId";
import {
  listFields,
  newProductRow,
  type ListedProduct,
  type ListFields,
  type ListTerms,
} from "./listProductRow";
import { sameCodes } from "./settle/sameCodes";

type Existing = Pick<Selectable<Database["product"]>, "id" | "status"> & ListFields & { code: string };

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

interface Applying {
  trx: Transaction<Database>;
  supplierId: string;
  terms: ListTerms;
  now: Date;
  applied: AppliedList;
  touched: string[];
  added: Insertable<Database["product"]>[];
}

const chunk = 500;

const existingOf = (trx: Transaction<Database>, supplierId: string): Promise<Existing[]> =>
  trx
    .selectFrom("product")
    .select(["id", "code", "status", "name", "brand", "presentation", "search_text", "units_per_pack"])
    .select(["list_price_e4", "is_list_with_vat", "vat_rate_e2", "is_vat_general"])
    .select(["supplier_price_e4", "quantity_note"])
    .select(["offer_price_e4", "offer_until_day", "unit", "unit_content_milli", "list_sheet"])
    .select(["list_row", "list_cells", "is_price_kept"])
    .where("supplier_id", "=", supplierId)
    .where("code", "is not", null)
    .$narrowType<{ code: string }>()
    .execute();

// Where its row is changes with every list, and the devices do not keep it.
const places = new Set<keyof ListFields>(["list_row", "list_cells"]);

const isSame = (before: ListFields, after: ListFields, isOnlySeen = false): boolean =>
  (Object.keys(after) as (keyof ListFields)[])
    .filter((column) => !isOnlySeen || !places.has(column))
    .every((column) => before[column] === after[column]);

const changeE2 = (beforeE4: number, nowE4: number): number =>
  Math.round(((nowE4 - beforeE4) / beforeE4) * 10_000);

// RF-LP-07: only products in force before count for the average; only a price that moved goes to the history.
const recordChange = (applied: AppliedList, change: ListChange): void => {
  if (change.beforeE4 !== null && change.nowE4 !== null)
    applied.stayedChangesE2.push(changeE2(change.beforeE4, change.nowE4));
  if (change.beforeE4 !== change.nowE4) applied.changes.push(change);
};

const recordRate = (applied: AppliedList, before: Existing, now: ListFields): void => {
  if (before.vat_rate_e2 === now.vat_rate_e2 && before.is_vat_general === now.is_vat_general) return;
  const { id: productId, vat_rate_e2: beforeE2, is_vat_general: wasGeneral } = before;
  applied.vatRates.push({ productId, beforeE2, wasGeneral });
};

// A product the supplier still lists: updated only if something changed; a discontinued one comes back as new.
const keep = async (applying: Applying, existing: Existing, fields: ListFields): Promise<void> => {
  const wasListed = existing.status !== "discontinued";
  const beforeE4 = wasListed ? existing.list_price_e4 : null;
  recordChange(applying.applied, { productId: existing.id, beforeE4, nowE4: fields.list_price_e4 });
  if (wasListed && isSame(existing, fields)) return;
  recordRate(applying.applied, existing, fields);
  await applying.trx.updateTable("product").set(fields).where("id", "=", existing.id).execute();
  if (!wasListed || !isSame(existing, fields, true)) applying.touched.push(existing.id);
};

// The product's id: the one it had, or a new one, queued in added.
const place = async (
  applying: Applying,
  product: ListedProduct,
  known: Existing | undefined,
): Promise<string> => {
  const fields = listFields(product, applying.terms, known);
  if (known) {
    await keep(applying, known, fields);
    return known.id;
  }
  const id = newId(applying.now);
  applying.applied.changes.push({ productId: id, beforeE4: null, nowE4: fields.list_price_e4 });
  applying.touched.push(id);
  applying.added.push(newProductRow(fields, { id, supplierId: applying.supplierId, now: applying.now }));
  return id;
};

const discontinue = async (applying: Applying, gone: Existing[]): Promise<void> => {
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
const addBarcodes = async (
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
const keepPrices = async (applying: Applying, kept: Existing[]): Promise<void> => {
  const ids = kept.filter(({ is_price_kept }) => !is_price_kept).map(({ id }) => id);
  for (let at = 0; at < ids.length; at += chunk)
    await applying.trx
      .updateTable("product")
      .set({ is_price_kept: 1 })
      .where("id", "in", ids.slice(at, at + chunk))
      .execute();
  applying.touched.push(...ids);
};

export const applyList = async (
  trx: Transaction<Database>,
  job: { supplierId: string; products: ListedProduct[]; kept: string[]; terms: ListTerms; now: Date },
): Promise<AppliedList> => {
  const applying: Applying = {
    ...job,
    trx,
    applied: { changes: [], stayedChangesE2: [], vatRates: [], version: null },
    touched: [],
    added: [],
  };
  const known = await existingOf(trx, job.supplierId);
  const same = sameCodes(
    known.map(({ code }) => code),
    [...job.products.map(({ code }) => code), ...job.kept],
  );
  const existing = new Map(known.map((row) => [same(row.code), row]));
  const barcodes: { code: string; product_id: string }[] = [];
  for (const product of job.products) {
    const { code } = product;
    const id = await place(applying, product, existing.get(code));
    existing.delete(code);
    barcodes.push(...product.barcodes.map((barcode) => ({ code: barcode, product_id: id })));
  }
  const { added } = applying;
  for (let at = 0; at < added.length; at += chunk)
    await trx
      .insertInto("product")
      .values(added.slice(at, at + chunk))
      .execute();
  await addBarcodes(applying, barcodes);
  const kept = job.kept.flatMap((code) => existing.get(code) ?? []);
  for (const code of job.kept) existing.delete(code);
  await keepPrices(applying, kept);
  await discontinue(
    applying,
    [...existing.values()].filter(({ status }) => status !== "discontinued"),
  );
  if (applying.touched.length) applying.applied.version = await bumpCatalogVersion(trx, applying.touched);
  return applying.applied;
};

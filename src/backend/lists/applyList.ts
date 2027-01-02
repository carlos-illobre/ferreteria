// CU-04 step 4, RF-LP-07, RF-LP-09, RF-LP-14: a supplier's new list replaces the one in force. Each product is
// found by the supplier's code, also without the zeros a program lost in front of it: changed ones are updated, new ones added, the
// ones no longer in it are marked discontinued (never deleted), and the ones nobody could say the price of (kept) stay as they were. Returns each list price that changed, for the history, and the products the
// devices must download again (ADR-0029 §2).
import type { Transaction } from "kysely";
import type { Database } from "@backend/db/schema";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { newId } from "@backend/app/newId";
import {
  addBarcodes,
  addProducts,
  discontinue,
  keepPrices,
  type AppliedList,
  type Applying,
  type Existing,
  type ListChange,
} from "./applyInBulk";
import {
  listFields,
  newProductRow,
  type ListedProduct,
  type ListFields,
  type ListTerms,
} from "./listProductRow";
import type { Recoded } from "./settle/identityCauses";
import { sameCodes } from "./settle/sameCodes";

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

const touches = (before: Existing, after: ListFields, wasListed: boolean): boolean =>
  !wasListed || !isSame(before, after, true);

// A product the supplier still lists: updated only if something changed; a discontinued one comes back as new.
const keep = async (applying: Applying, existing: Existing, fields: ListFields): Promise<void> => {
  const wasListed = existing.status !== "discontinued";
  const beforeE4 = wasListed ? existing.list_price_e4 : null;
  recordChange(applying.applied, { productId: existing.id, beforeE4, nowE4: fields.list_price_e4 });
  if (wasListed && isSame(existing, fields)) return;
  recordRate(applying.applied, existing, fields);
  await applying.trx.updateTable("product").set(fields).where("id", "=", existing.id).execute();
  if (touches(existing, fields, wasListed)) applying.touched.push(existing.id);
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

export interface ListToApply {
  supplierId: string;
  products: ListedProduct[];
  kept: string[];
  // The ones a person said came with another code.
  recoded: Recoded[];
  terms: ListTerms;
  now: Date;
}

// The code each product of before has in the new list. One that had that other code once goes by its own.
const codeNow = (known: Existing[], { recoded, products, kept }: ListToApply): ((code: string) => string) => {
  const own = new Set(known.map(({ code }) => code));
  const moved = new Map(recoded.filter(({ to }) => !own.has(to)).map(({ from, to }) => [from, to]));
  const same = sameCodes([...own], [...products.map(({ code }) => code), ...kept]);
  return (code) => moved.get(code) ?? same(code);
};

export const applyList = async (trx: Transaction<Database>, job: ListToApply): Promise<AppliedList> => {
  const applying: Applying = {
    ...job,
    trx,
    applied: { changes: [], stayedChangesE2: [], vatRates: [], version: null },
    touched: [],
    added: [],
  };
  const known = await existingOf(trx, job.supplierId);
  const same = codeNow(known, job);
  const existing = new Map(known.map((row) => [same(row.code), row]));
  const barcodes: { code: string; product_id: string }[] = [];
  for (const product of job.products) {
    const { code } = product;
    const id = await place(applying, product, existing.get(code));
    existing.delete(code);
    barcodes.push(...product.barcodes.map((barcode) => ({ code: barcode, product_id: id })));
  }
  await addProducts(applying);
  await addBarcodes(applying, barcodes);
  const isKept = new Set(job.kept);
  await keepPrices(
    applying,
    [...existing].filter(([code]) => isKept.has(code)).map(([, row]) => row),
  );
  for (const code of isKept) existing.delete(code);
  await discontinue(applying, [...existing.values()]);
  if (applying.touched.length) applying.applied.version = await bumpCatalogVersion(trx, applying.touched);
  return applying.applied;
};

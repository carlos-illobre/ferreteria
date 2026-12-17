// CU-14, RF-CC-04: the products of the lines on account, with what prices them today (the list, its VAT and the
// discount of the last order sent, RF-PR-08) and what the screen says of them. Products are never deleted.
import type { Kysely } from "kysely";
import { fileUrl } from "@backend/app/fileUrl";
import { lastOrderDiscounts } from "@backend/app/lastOrderDiscounts";
import type { Database } from "@backend/db/schema";
import type { AccountProduct } from "@shared/customers/types";
import { fromE2 } from "@shared/units/fromE2";
import { fromE4 } from "@shared/units/fromE4";

export const accountProducts = async (db: Kysely<Database>, ids: string[]): Promise<AccountProduct[]> => {
  if (!ids.length) return [];
  const [rows, discounts] = await Promise.all([
    db
      .selectFrom("product")
      .innerJoin("supplier", "supplier.id", "product.supplier_id")
      .select([
        "product.id",
        "product.name",
        "product.unit",
        "product.thumb_hash",
        "supplier.name as supplier",
      ])
      .select(["product.list_price_e4", "product.is_list_with_vat", "product.vat_rate_e2"])
      .where("product.id", "in", ids)
      .orderBy("product.id")
      .execute(),
    lastOrderDiscounts(db, ids),
  ]);
  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    supplier: row.supplier,
    unit: row.unit,
    // A provisional product read without a price has none yet (RF-PR-08).
    listPrice: fromE4(row.list_price_e4) ?? 0,
    listIncludesVat: row.is_list_with_vat === 1,
    vatRate: row.vat_rate_e2 / 100,
    lastOrderDiscount: fromE2(discounts.get(row.id) ?? null),
    // The phone's list shows the thumbnail (ADR-0026 §1).
    photoUrl: fileUrl(row.thumb_hash),
  }));
};

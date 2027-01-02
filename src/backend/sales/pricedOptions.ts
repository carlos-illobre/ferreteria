// RF-VE-16: the products like a line, as the screen shows them to pick from, with what prices them.
import type { Kysely } from "kysely";
import { lastOrderDiscounts } from "@backend/app/lastOrderDiscounts";
import { priceFactsOf } from "@backend/app/priceFactsOf";
import { unitOfRow } from "@backend/app/unitOfRow";
import type { Database } from "@backend/db/schema";
import type { NotebookOption } from "@shared/sales/types";
import { priceFromCost } from "@shared/sell/priceFromCost";
import type { PriceFacts } from "@shared/sell/types";
import { fromE2 } from "@shared/units/fromE2";

export interface PricedOption {
  option: NotebookOption;
  facts: PriceFacts;
  // null: never sold.
  lastMarkup: number | null;
}

export const pricedOptions = async (
  db: Kysely<Database>,
  ids: string[],
): Promise<Map<string, PricedOption>> => {
  // Never an empty list: PostgreSQL does not take it.
  const asked = ["", ...ids];
  const rows = await db
    .selectFrom("product")
    .innerJoin("supplier", "supplier.id", "product.supplier_id")
    .select(["product.id", "product.name", "brand", "status", "supplier.name as supplier"])
    .select(["list_price_e4", "is_list_with_vat", "vat_rate_e2", "last_markup_e2"])
    .select(["unit", "unit_content_milli"])
    .where("product.id", "in", asked)
    .execute();
  const discounts = await lastOrderDiscounts(db, asked);
  return new Map(
    rows.map(({ id, name, brand, supplier, status, last_markup_e2, ...row }) => {
      const facts = priceFactsOf({ id, ...row }, discounts.get(id) ?? null);
      const lastMarkup = fromE2(last_markup_e2);
      const price = priceFromCost(facts, lastMarkup, null).unitPrice;
      const sold = row.unit === null ? {} : unitOfRow(row);
      const option: Omit<NotebookOption, "isDiscontinued"> = {
        ...{ id, name, brand: brand ?? "", supplier, price, ...sold },
      };
      return [id, { option: { ...option, isDiscontinued: status === "discontinued" }, facts, lastMarkup }];
    }),
  );
};

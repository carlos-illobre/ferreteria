// RF-IN-07, CU-12: the counted products under their minimum stock, by supplier, the ones already out first. A
// product already in an open order (draft, sent or partly received) is not suggested again.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";
import { isBelowMinStock } from "@shared/catalog/isBelowMinStock";
import type { SuggestedProduct, SupplierSuggestions } from "@shared/orders/types";

const candidates = (db: Kysely<Database>) =>
  db
    .selectFrom("product")
    .innerJoin("supplier", "supplier.id", "product.supplier_id")
    .select([
      "product.id",
      "product.name",
      "product.unit",
      "product.unit_content_milli",
      "product.list_price_e4",
      "product.is_list_with_vat",
      "product.vat_rate_e2",
      "product.stock_milli",
      "product.min_stock_milli",
      "supplier.name as supplier",
    ])
    .where("product.is_counted", "=", 1)
    .where("product.min_stock_milli", "is not", null)
    .where("product.status", "!=", "discontinued")
    .where("product.linked_product_id", "is", null)
    .where("product.id", "not in", (eb) =>
      eb
        .selectFrom("purchase_order_line as line")
        .innerJoin("purchase_order as purchase", "purchase.id", "line.order_id")
        .select("line.product_id")
        .where("purchase.status", "in", ["draft", "sent", "partial"]),
    )
    .orderBy("supplier.name")
    .orderBy("product.name")
    .$narrowType<{ min_stock_milli: number }>()
    .execute();

type Candidate = Awaited<ReturnType<typeof candidates>>[number];

// RF-VE-18: in what the supplier sells: under a minimum of 30 kg, with 4, 2 bags of 25.
const missingOf = (product: Candidate): Pick<SuggestedProduct, "missing" | "unit"> => {
  const { unit, unit_content_milli: content } = product;
  const missing = product.min_stock_milli - product.stock_milli;
  return content === null
    ? { missing: missing / 1000, unit }
    : { missing: Math.ceil(missing / content), unit: null };
};

const suggestedOf = (product: Candidate): SuggestedProduct => ({
  productId: product.id,
  name: product.name,
  ...missingOf(product),
  listPrice: (product.list_price_e4 ?? 0) / 10_000,
  listIncludesVat: product.is_list_with_vat === 1,
  vatRate: product.vat_rate_e2 / 100,
  isOut: product.stock_milli <= 0,
});

const below = (product: Candidate): SuggestedProduct[] =>
  isBelowMinStock(product.stock_milli / 1000, { location: null, minStock: product.min_stock_milli / 1000 })
    ? [suggestedOf(product)]
    : [];

export const suggestionsOf = async (db: Kysely<Database>): Promise<SupplierSuggestions[]> => {
  const groups = new Map<string, SuggestedProduct[]>();
  for (const product of await candidates(db))
    groups.set(product.supplier, [...(groups.get(product.supplier) ?? []), ...below(product)]);
  return [...groups]
    .map(([supplier, products]) => ({
      supplier,
      products: products.sort((a, b) => Number(b.isOut) - Number(a.isOut)),
    }))
    .filter(({ products }) => products.length > 0);
};

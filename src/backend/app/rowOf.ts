// ADR-0029 §1, ADR-0023: a product as the devices keep it: amounts in pesos, percentages 0–100, the stock only
// once counted (RF-IN-02), the files by their address (ADR-0026 §6).
import type { Selectable } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import type { CatalogRow } from "@shared/catalog/types";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { fromE2 } from "@shared/units/fromE2";
import { listPrices } from "@shared/sell/listPrices";
import { perSaleUnit } from "@shared/sell/perSaleUnit";
import { fileUrl } from "./fileUrl";
import type { LastDiscount } from "./lastOrderDiscounts";
import { unitOfRow } from "./unitOfRow";

export interface RowFacts {
  product: Selectable<Database["product"]>;
  supplier: string;
  // When the supplier's list in force came in; the product's own arrival without one.
  listedAt: string;
  // The associated barcode first, then the list's (RF-VE-10).
  barcodes: string[];
  lastDiscount: LastDiscount | null;
}

const stockOf = ({ is_counted, stock_milli }: RowFacts["product"]): number | null =>
  is_counted ? stock_milli / 1000 : null;

// A provisional product has no code, brand nor presentation (RF-CO-08).
const textsOf = (product: RowFacts["product"]): Pick<CatalogRow, "brand" | "presentation" | "code"> => ({
  brand: product.brand ?? "",
  presentation: product.presentation ?? "",
  code: product.code ?? "",
});

// RF-CO-05: each of the order's, only when they are several.
const discountOf = (last: LastDiscount | null): Pick<CatalogRow, "lastOrderDiscount" | "lastOrderChain"> => ({
  lastOrderDiscount: last && last.e2 / 100,
  ...(last && last.chain.length > 1 ? { lastOrderChain: last.chain } : {}),
});

// RF-VE-18: per unit of sale, the same sum as where the server prices (priceFactsOf). RF-PR-08: a provisional product read
// without a price has none yet.
const pricesOf = (
  row: RowFacts["product"],
): Pick<CatalogRow, "listPrice" | "listedPrice" | "content" | "supplierSuggestedPrice"> => {
  const { content } = unitOfRow(row);
  const suggested = row.supplier_price_e4;
  return {
    ...listPrices((row.list_price_e4 ?? 0) / 10_000, content),
    supplierSuggestedPrice: suggested === null ? null : perSaleUnit(suggested / 10_000, content),
  };
};

// RF-VE-18: only of what a person chose the unit of, to ask about it when what it brings changes; the others', each screen asks the server.
const minOf = ({
  unit_content_milli,
  min_stock_milli: min,
}: RowFacts["product"]): Pick<CatalogRow, "minStock"> =>
  unit_content_milli === null || min === null ? {} : { minStock: min / 1000 };

export const rowOf = ({ product, supplier, listedAt, barcodes, lastDiscount }: RowFacts): CatalogRow => ({
  id: product.id,
  name: product.name,
  ...textsOf(product),
  supplier,
  barcode: barcodes[0] ?? null,
  barcodes,
  ...pricesOf(product),
  ...minOf(product),
  listIncludesVat: product.is_list_with_vat === 1,
  listDate: `del ${dayMonth(businessDay(new Date(listedAt)))}`,
  quantityNote: product.quantity_note,
  vatRate: product.vat_rate_e2 / 100,
  ...discountOf(lastDiscount),
  lastMarkup: fromE2(product.last_markup_e2),
  unit: product.unit,
  saleStep: product.sale_step_milli === null ? null : product.sale_step_milli / 1000,
  stock: stockOf(product),
  isCounted: product.is_counted === 1,
  isDiscontinued: product.status === "discontinued",
  ...(product.is_price_kept ? { isPriceKept: true as const } : {}),
  ...(product.is_price_doubted ? { isPriceDoubted: true as const } : {}),
  status: product.status,
  // Vender brings the last manual price with its sales (CU-09).
  lastManualPrice: null,
  photoUrl: fileUrl(product.photo_hash),
  thumbUrl: fileUrl(product.thumb_hash),
  searchText: product.search_text,
});

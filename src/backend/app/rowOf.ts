// ADR-0029 §1, ADR-0023: a product as the devices keep it: amounts in pesos, percentages 0–100, the stock only
// once counted (RF-IN-02), the files by their address (ADR-0026 §6).
import type { Selectable } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import type { CatalogRow } from "@shared/catalog/types";
import { dayMonth } from "@shared/dates/dayMonth";

export interface RowFacts {
  product: Selectable<Database["product"]>;
  supplier: string;
  // When the supplier's list in force came in; the product's own arrival without one.
  listedAt: string;
  // The associated barcode first, then the list's (RF-VE-10).
  barcodes: string[];
  lastOrderDiscountE2: number | null;
}

const fromE4 = (value: number | null): number | null => (value === null ? null : value / 10_000);
const fromE2 = (value: number | null): number | null => (value === null ? null : value / 100);
const fileUrl = (hash: string | null): string | null => (hash === null ? null : `/api/files/${hash}.webp`);

const stockOf = ({ is_counted, stock_milli }: RowFacts["product"]): number | null =>
  is_counted ? stock_milli / 1000 : null;

// A provisional product has no code, brand nor presentation (RF-CO-08).
const textsOf = (product: RowFacts["product"]): Pick<CatalogRow, "brand" | "presentation" | "code"> => ({
  brand: product.brand ?? "",
  presentation: product.presentation ?? "",
  code: product.code ?? "",
});

export const rowOf = ({
  product,
  supplier,
  listedAt,
  barcodes,
  lastOrderDiscountE2,
}: RowFacts): CatalogRow => ({
  id: product.id,
  name: product.name,
  ...textsOf(product),
  supplier,
  barcode: barcodes[0] ?? null,
  barcodes,
  // A provisional product read without a price has none yet (RF-PR-08).
  listPrice: fromE4(product.list_price_e4) ?? 0,
  listIncludesVat: product.is_list_with_vat === 1,
  listDate: `del ${dayMonth(businessDay(new Date(listedAt)))}`,
  quantityNote: product.quantity_note,
  vatRate: product.vat_rate_e2 / 100,
  lastOrderDiscount: fromE2(lastOrderDiscountE2),
  lastMarkup: fromE2(product.last_markup_e2),
  unit: product.unit,
  stock: stockOf(product),
  isCounted: product.is_counted === 1,
  isDiscontinued: product.status === "discontinued",
  status: product.status,
  supplierSuggestedPrice: fromE4(product.supplier_price_e4),
  // Vender brings the last manual price with its sales (CU-09).
  lastManualPrice: null,
  photoUrl: fileUrl(product.photo_hash),
  thumbUrl: fileUrl(product.thumb_hash),
  searchText: product.search_text,
});

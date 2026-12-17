// CU-04 RF-LP-11 RF-LP-13 RF-LP-14 RF-LP-16: the columns of a product that come from its supplier's list, and a
// new product as a list brings it. A symbolic price makes it not for sale (RF-LP-14).
import type { Insertable } from "kysely";
import type { Database } from "@backend/db/schema";
import { foldSearchText } from "@shared/catalog/foldSearchText";
import type { ParsedList } from "./parsedList";

type Product = Database["product"];
export type ListedProduct = ParsedList["products"][number];

export type ListFields = Pick<
  Product,
  | "name"
  | "brand"
  | "presentation"
  | "search_text"
  | "units_per_pack"
  | "list_price_e4"
  | "is_list_with_vat"
  | "vat_rate_e2"
  | "supplier_price_e4"
  | "quantity_note"
  | "offer_price_e4"
  | "offer_until_day"
  | "unit"
  | "status"
  | "list_sheet"
>;

// How the import reads the list: whether its prices include VAT and the symbolic price (param symbolic).
export interface ListTerms {
  isWithVat: boolean;
  symbolicE4: number;
}

// ADR-0022 §4: name, brand, code and presentation, folded.
const searchText = (product: ListedProduct): string =>
  foldSearchText(
    [product.name, product.brand, product.code, product.presentation]
      .filter((part) => part !== null)
      .join(" "),
  );

// A unit the list does not say keeps the one the product had.
export const listFields = (product: ListedProduct, terms: ListTerms, unit: Product["unit"]): ListFields => ({
  name: product.name,
  brand: product.brand,
  presentation: product.presentation,
  search_text: searchText(product),
  units_per_pack: product.unitsPerPack,
  list_price_e4: product.listPriceE4,
  is_list_with_vat: terms.isWithVat ? 1 : 0,
  vat_rate_e2: product.vatRateE2,
  supplier_price_e4: product.supplierPriceE4,
  quantity_note: product.quantityNote,
  offer_price_e4: product.offerPriceE4,
  offer_until_day: product.offerUntilDay,
  unit: product.unit ?? unit,
  status: product.listPriceE4 <= terms.symbolicE4 ? "notForSale" : "listed",
  list_sheet: product.sheet,
});

export const newProductRow = (
  fields: ListFields,
  ids: { id: string; supplierId: string; code: string; now: Date },
): Insertable<Product> => ({
  ...fields,
  id: ids.id,
  supplier_id: ids.supplierId,
  code: ids.code,
  sale_step_milli: null,
  stock_milli: 0,
  is_counted: 0,
  location: null,
  min_stock_milli: null,
  last_markup_e2: null,
  photo_hash: null,
  thumb_hash: null,
  linked_product_id: null,
  // bumpCatalogVersion stamps it in the same transaction.
  catalog_version: 0,
  created_at: ids.now.toISOString(),
});

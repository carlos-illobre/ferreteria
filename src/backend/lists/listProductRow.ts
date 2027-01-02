// CU-04 RF-LP-11 RF-LP-13 RF-LP-14 RF-LP-16: the columns of a product that come from its supplier's list, and a
// new product as a list brings it. A symbolic price makes it not for sale (RF-LP-14).
import type { Insertable } from "kysely";
import type { Database } from "@backend/db/schema";
import { productSearchText } from "@shared/catalog/productSearchText";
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
  | "unit_content_milli"
  | "status"
  | ("list_sheet" | "list_row" | "list_cells" | "code")
> & { is_vat_general: 0 | 1; is_price_kept: 0 | 1 };

type HadUnit = Pick<ListFields, "unit" | "unit_content_milli">;

// How the import reads the list: whether its prices include VAT, the rate of the products it says none of (param vat)
// and the symbolic price (param symbolic).
export interface ListTerms {
  isWithVat: boolean;
  generalVatE2: number;
  symbolicE4: number;
}

// RF-LP-05, RF-PR-16: the rate the list says, or else the general one.
const vatOf = (
  rateE2: number | null,
  terms: ListTerms,
): Pick<ListFields, "vat_rate_e2" | "is_vat_general"> =>
  rateE2 === null
    ? { vat_rate_e2: terms.generalVatE2, is_vat_general: 1 }
    : { vat_rate_e2: rateE2, is_vat_general: 0 };

// A unit the list does not say keeps the one the product had, with what it brings (RF-VE-18); the one it says is the list's, as its price.
const unitOf = (listed: ListedProduct["unit"], had: HadUnit | undefined): HadUnit =>
  listed === null && had
    ? { unit: had.unit, unit_content_milli: had.unit_content_milli }
    : { unit: listed, unit_content_milli: null };

const placeOf = ({
  sheet: list_sheet,
  place,
}: ListedProduct): Pick<ListFields, "list_sheet" | "list_row" | "list_cells"> =>
  place
    ? { list_sheet, list_row: place.row, list_cells: JSON.stringify(place.columns) }
    : { list_sheet, list_row: null, list_cells: null };

export const listFields = (
  product: ListedProduct,
  terms: ListTerms,
  had: HadUnit | undefined,
): ListFields => ({
  name: product.name,
  brand: product.brand,
  presentation: product.presentation,
  search_text: productSearchText(product),
  units_per_pack: product.unitsPerPack,
  list_price_e4: product.listPriceE4,
  is_list_with_vat: terms.isWithVat ? 1 : 0,
  ...vatOf(product.vatRateE2, terms),
  supplier_price_e4: product.supplierPriceE4,
  quantity_note: product.quantityNote,
  offer_price_e4: product.offerPriceE4,
  offer_until_day: product.offerUntilDay,
  ...unitOf(product.unit, had),
  status: product.listPriceE4 <= terms.symbolicE4 ? "notForSale" : "listed",
  ...placeOf(product),
  is_price_kept: 0,
  // RF-LP-09: with the zeros the list gives it now.
  code: product.code,
});

export const newProductRow = (
  fields: ListFields,
  ids: { id: string; supplierId: string; now: Date },
): Insertable<Product> => ({
  ...fields,
  id: ids.id,
  supplier_id: ids.supplierId,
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

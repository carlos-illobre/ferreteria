// What Vender exchanges with the backend (CU-09, CU-07). Amounts in pesos, percentages as 0–100.
import type { DiscountChain } from "../orders/discountChain";
import type { InferOutput } from "valibot";
import type { chargeSaleSchema, checkPricesSchema, paymentMethodIds } from "./schemas";

// Units sold by fractions (RF-VE-07); a product without one is sold by the unit («un.»).
export type SaleUnit = "m" | "kg" | "l";

// RF-VE-18, ADR-0023 §8: what a quantity of a product is in: a unit and how much of it what the list says brings, as a person
// chose it. Without content, in what the list says.
export interface SoldBy {
  unit?: SaleUnit | null | undefined;
  content?: number | null | undefined;
}

export type InvoiceType = "A" | "B";

// Its price is per unit of when it was typed (SoldBy).
export interface ManualPriceRecord extends SoldBy {
  price: number;
  date: string;
  by: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  presentation: string;
  supplier: string;
  code: string;
  // EAN-13 digits without spaces; null until one is associated (RF-VE-10).
  barcode: string | null;
  // The supplier's list price, per unit of sale, and whether it already includes VAT (RF-LP-17).
  listPrice: number;
  // RF-VE-18: with a unit chosen by a person, how much of it what the list says brings, and the price of that.
  content?: number | undefined;
  listedPrice?: number | undefined;
  // And its minimum, if it has one (RF-IN-07): what it brings cannot be changed without asking for it.
  minStock?: number;
  listIncludesVat: boolean;
  // When the list in use was imported, as «Más datos» says it («importada hoy, 09:12»).
  listDate: string;
  // The quantity discount the list writes, shown as it comes (RF-LP-13).
  quantityNote: string | null;
  vatRate: number;
  // Discount of the last order to the supplier (RF-PR-08); null when there was none.
  lastOrderDiscount: number | null;
  // RF-CO-05: each of that order's, when they are several, in hundredths of a percent.
  lastOrderChain?: DiscountChain;
  // null: never sold, so no markup is preselected (RF-PR-03).
  lastMarkup: number | null;
  unit: SaleUnit | null;
  // RF-VE-07, ADR-0029 §1: the product's own sale step, in its unit; null: its unit's from Administración.
  saleStep: number | null;
  stock: number | null;
  isCounted: boolean;
  isDiscontinued: boolean;
  supplierSuggestedPrice: number | null;
  lastManualPrice: ManualPriceRecord | null;
  // RF-LP-21: «Sin actualizar»: its price is the one of a list before; absent: it is not.
  isPriceKept?: true;
  // RF-LP-24: «Precio en duda»: somebody said it is wrong; absent: nobody did. It is sold all the same.
  isPriceDoubted?: true;
  photoUrl: string | null;
}

// What a product's price comes from (RF-PR-01, RF-PR-08): the server answers these when the device priced a
// line with older ones (RF-PR-13).
export type PriceFacts = Pick<
  Product,
  "id" | "listPrice" | "listedPrice" | "content" | "listIncludesVat" | "vatRate" | "lastOrderDiscount"
> & { unit?: SaleUnit | null };

// Its quantity and its manual price are in the unit the product had when they were written (SoldBy; RF-VE-18).
export interface SaleLine extends SoldBy {
  productId: string;
  quantity: number;
  markup: number | null;
  manualPrice: number | null;
  // The suggested discount of the supplier's last order, applied to a product without orders (RF-PR-08).
  supplierDiscount: number | null;
}

export interface Customer {
  id: string;
  name: string;
  invoiceType: InvoiceType;
  canUseAccount: boolean;
  debt: number | null;
}

export type PaymentMethodId = (typeof paymentMethodIds)[number];

export interface PaymentMethod {
  id: PaymentMethodId;
  name: string;
  // Surcharge (negative: discount) of RF-PR-11.
  surcharge: number;
}

// Parameters of Administración that Vender uses (RF-CF-04).
export interface PricingSettings {
  markups: number[];
  roundMultiple: number;
  manualPriceThreshold: number;
  unitSteps: Record<SaleUnit, number>;
  supplierDiscounts: Record<string, number>;
}

export interface Sale {
  lines: SaleLine[];
  isCharged: boolean;
}

// What GET /api/sell/sell answers besides the products, which come from the device's catalog (ADR-0029).
export interface SellScreenData {
  customers: Customer[];
  paymentMethods: PaymentMethod[];
  settings: PricingSettings;
  // RF-PR-05: the last price typed by hand of each product that has one, by product id.
  manualPrices: Record<string, ManualPriceRecord>;
}

export type ChargeLine = InferOutput<typeof chargeSaleSchema>["lines"][number];
export type CheckPrices = InferOutput<typeof checkPricesSchema>;
export type ChargeSale = InferOutput<typeof chargeSaleSchema>;

// RF-PR-13: the products whose price the device had old; empty when every line keeps its price, and then the
// server's signed approval of those prices, which the charge carries (null while some changed).
export interface PriceCheck {
  newPrices: PriceFacts[];
  approval: string | null;
}

// CU-09 step 5: the sale recorded and what was charged, rounded (RF-PR-06).
export interface ChargeDone {
  saleId: string;
  total: number;
}

// CU-25: a sale that arrived later, as it was recorded; doneAt, when it was made.
export interface OfflineSaleDone extends ChargeDone {
  doneAt: string;
}

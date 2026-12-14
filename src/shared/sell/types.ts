// What Vender exchanges with the backend (CU-09, CU-07). Amounts in pesos, percentages as 0–100.

// Units sold by fractions (RF-VE-07); a product without one is sold by the unit («un.»).
export type SaleUnit = "m" | "kg" | "l";

export type InvoiceType = "A" | "B";

export interface ManualPriceRecord {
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
  // The supplier's list price and whether it already includes VAT (RF-LP-17).
  listPrice: number;
  listIncludesVat: boolean;
  // When the list in use was imported, as «Más datos» says it («importada hoy, 09:12»).
  listDate: string;
  // The quantity discount the list writes, shown as it comes (RF-LP-13).
  quantityNote: string | null;
  vatRate: number;
  // Discount of the last order to the supplier (RF-PR-08); null when there was none.
  lastOrderDiscount: number | null;
  // null: never sold, so no markup is preselected (RF-PR-03).
  lastMarkup: number | null;
  unit: SaleUnit | null;
  stock: number | null;
  isCounted: boolean;
  isDiscontinued: boolean;
  supplierSuggestedPrice: number | null;
  lastManualPrice: ManualPriceRecord | null;
  photoUrl: string | null;
}

export interface SaleLine {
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

export type PaymentMethodId = "cash" | "mp" | "transfer" | "debit" | "credit" | "account";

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

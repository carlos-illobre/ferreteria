// What Productos and a product's own screen exchange with the backend (CU-06, CU-07, CU-08).
import type { Product } from "../sell/types";

// Discontinued: its supplier took it out of the list; provisional: it came in a delivery note and is
// in no list yet (RF-CO-08); not for sale: a symbolic price in the list (RF-LP-14).
export type ProductStatus = "listed" | "discontinued" | "provisional" | "notForSale";

// Where it is in the shop and under how many units it is suggested for the next order (RF-IN-06,
// RF-IN-07). Both optional.
export interface StockPlace {
  location: string | null;
  minStock: number | null;
}

export interface ProductBarcode {
  code: string;
  // From the supplier's list, or associated by scanning it (RF-VE-10).
  isFromList: boolean;
}

// The supplier's list price without VAT at the end of a month (RF-LP-07).
export interface MonthPrice {
  month: string;
  price: number;
}

// Everything known of a product, for its own screen (P-03).
export interface ProductFile extends StockPlace {
  product: Product;
  // The name the screen is titled with («Llave ajustable 6″ Bulit»).
  shortName: string;
  status: ProductStatus;
  // When it was last counted («05/12, 10:12»); null while it was never counted.
  countedAt: string | null;
  // The sheet of the supplier's file the product comes from.
  listSheet: string | null;
  // The last twelve months, oldest first.
  priceHistory: MonthPrice[];
  barcodes: ProductBarcode[];
}

// Units taken out of the stock, always with a reason (RF-IN-08, RF-IN-12).
export interface WriteOff {
  productId: string;
  quantity: number;
  reason: string;
}

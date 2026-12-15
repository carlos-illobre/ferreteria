import { productEdits, type ProductEdits } from "@domain/ProductEdits/productEdits";
import { chargeActions, type ChargeActions } from "./actions/chargeActions";
import { lineActions, type LineActions } from "./actions/lineActions";
import { saveProduct } from "./api";
import type { Sell } from "./createSell";

export interface SellActions extends LineActions, ChargeActions, ProductEdits {}

// What the seller can do with the sale in progress; a product's new barcode or photo is saved (CU-06).
export const sellActions = (sell: Sell): SellActions => ({
  ...lineActions(sell),
  ...chargeActions(sell),
  ...productEdits(sell.products, saveProduct),
});

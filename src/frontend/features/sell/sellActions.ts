// What the seller can do with the sale in progress; a product's new barcode or photo is saved (CU-06).
import { productEdits, type ProductEdits } from "@domain/ProductEdits/productEdits";
import { chargeActions, type ChargeActions } from "./actions/chargeActions";
import { lineActions, type LineActions } from "./actions/lineActions";
import type { Sell } from "./createSell";

export interface SellActions
  extends LineActions, ChargeActions, Pick<ProductEdits, "saveBarcode" | "removeBarcode" | "savePhoto"> {}

export const sellActions = (sell: Sell): SellActions => {
  const { saveBarcode, removeBarcode, savePhoto } = productEdits(sell.products);
  return { ...lineActions(sell), ...chargeActions(sell), saveBarcode, removeBarcode, savePhoto };
};

// What the seller can do with the sale in progress; a product's new barcode or photo is saved (CU-06).
import { productEdits, type ProductEdits } from "@domain/ProductEdits/productEdits";
import { chargeActions, type ChargeActions } from "./actions/chargeActions";
import { confirmActions, type ConfirmActions } from "./actions/confirmActions";
import { lineActions, type LineActions } from "./actions/lineActions";
import type { Sell } from "./createSell";

export interface SellActions
  extends LineActions, ChargeActions, ConfirmActions, Pick<ProductEdits, "saveBarcode" | "savePhoto"> {}

export const sellActions = (sell: Sell): SellActions => {
  const { saveBarcode, savePhoto } = productEdits(sell.products);
  const charging = chargeActions(sell);
  return {
    ...lineActions(sell),
    ...charging,
    ...confirmActions(sell, charging.charge),
    saveBarcode,
    savePhoto,
  };
};

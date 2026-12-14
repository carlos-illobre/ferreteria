import { chargeActions, type ChargeActions } from "./actions/chargeActions";
import { lineActions, type LineActions } from "./actions/lineActions";
import type { SellData } from "./api";
import { createSellStore, type SellStore } from "./createSellStore";

export interface Sell extends SellStore, LineActions, ChargeActions {}

// The sale in progress and what the seller can do with it.
export const createSell = (data: SellData): Sell => {
  const store = createSellStore(data);
  return { ...store, ...lineActions(store), ...chargeActions(store) };
};

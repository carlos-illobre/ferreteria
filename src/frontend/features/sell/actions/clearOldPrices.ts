// RF-PR-13: the prices shown before the server's new ones go.
import type { Sell } from "../createSell";

export const clearOldPrices = (store: Sell): void => {
  store.oldPrices.value = {};
  store.oldTotal.value = null;
};

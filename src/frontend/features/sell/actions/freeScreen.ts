// CU-09 step 5: charged, the screen is free for the next customer at once. Answers how to put the sale back («Deshacer»).
import type { Sell } from "../createSell";
import { clearOldPrices } from "./clearOldPrices";
import { setCustomer } from "./setCustomer";

export const freeScreen = (store: Sell): (() => void) => {
  const before = { lines: store.lines.value, customer: store.customer.value, invoice: store.invoice.value };
  const paymentId = store.paymentId.value;
  const saleRef = store.saleRef.value;
  store.saleRef.value = Symbol("sale");
  clearOldPrices(store);
  store.lines.value = [];
  setCustomer(store, null);
  return () => {
    store.saleRef.value = saleRef;
    store.lines.value = before.lines;
    setCustomer(store, before.customer);
    store.invoice.value = before.invoice;
    store.paymentId.value = paymentId;
  };
};

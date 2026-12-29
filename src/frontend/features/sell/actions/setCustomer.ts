// CU-09: who buys.
import type { Customer } from "@shared/sell/types";
import type { Sell } from "../createSell";

// RF-VE-03: the invoice follows the customer; a customer who cannot use the account drops it.
export const setCustomer = (store: Sell, customer: Customer | null): void => {
  store.customer.value = customer;
  store.invoice.value = customer ? customer.invoiceType : "B";
  const canUseAccount = Boolean(customer?.canUseAccount);
  if (store.paymentId.value === "account" && !canUseAccount) store.paymentId.value = "cash";
};

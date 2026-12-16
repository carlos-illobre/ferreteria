import { formatMoney } from "@lib/format/formatMoney";
import { showToast } from "@lib/ui/index";
import type { Customer, InvoiceType, PaymentMethodId, Product } from "@shared/sell/types";
import { saveCharge } from "../api";
import type { Sell } from "../createSell";

export interface ChargeActions {
  setInvoice: (invoice: InvoiceType) => void;
  setCustomer: (customer: Customer | null) => void;
  choosePayment: (id: PaymentMethodId) => void;
  charge: () => Promise<void>;
  // RF-PR-13: the server answered «el precio cambió» with these products; the sale was not charged.
  showNewPrices: (changed: Product[]) => void;
  startOver: () => void;
}

// RF-VE-03: the invoice follows the customer; a customer who cannot use the account drops it.
const setCustomer = (store: Sell, customer: Customer | null): void => {
  store.customer.value = customer;
  store.invoice.value = customer ? customer.invoiceType : "B";
  const canUseAccount = Boolean(customer?.canUseAccount);
  if (store.paymentId.value === "account" && !canUseAccount) store.paymentId.value = "cash";
};

// RF-VE-04: the account needs a customer who can use it; without one, the seller picks it first.
const choosePayment = (store: Sell, id: PaymentMethodId): void => {
  const customer = store.customer.value;
  if (id !== "account" || customer?.canUseAccount) {
    store.paymentId.value = id;
    return;
  }
  if (customer) showToast({ text: `«${customer.name}» no puede llevar a cuenta`, icon: "ban" });
  else store.customerPick.value = "account";
};

const clearOldPrices = (store: Sell): void => {
  store.oldPrices.value = {};
  store.oldTotal.value = null;
};

// RF-PR-13: the lines whose price changed keep the one shown, struck through, next to the new one; a
// manual price does not depend on the product, so it never changes.
const showNewPrices = (store: Sell, changed: Product[]): void => {
  const shown = new Map(store.lines.value.map((line) => [line.productId, store.unitPrice(line)]));
  const oldTotal = store.total.value;
  const byId = new Map(changed.map((product) => [product.id, product]));
  store.products.value = store.products.value.map((product) => byId.get(product.id) ?? product);
  const old: Record<string, number> = {};
  for (const line of store.lines.value) {
    const was = shown.get(line.productId);
    if (typeof was === "number" && was !== store.unitPrice(line)) old[line.productId] = was;
  }
  store.oldPrices.value = old;
  store.oldTotal.value = oldTotal;
};

// CU-09 step 5: the sale is recorded and the screen is free for the next customer; undo brings it back.
const charge = async (store: Sell): Promise<void> => {
  const total = store.total.value;
  const lines = store.lines.value;
  if (store.isCharging.value) return;
  store.isCharging.value = true;
  await saveCharge();
  store.isCharging.value = false;
  clearOldPrices(store);
  store.lines.value = [];
  setCustomer(store, null);
  showToast({
    text: `Cobrado · ${formatMoney(total)}`,
    isOk: true,
    onUndo: () => (store.lines.value = lines),
    undoneText: "Se anuló el cobro: la venta volvió a la pantalla",
  });
};

export const chargeActions = (store: Sell): ChargeActions => ({
  setInvoice: (invoice) => (store.invoice.value = invoice),
  setCustomer: (customer) => setCustomer(store, customer),
  choosePayment: (id) => choosePayment(store, id),
  charge: () => charge(store),
  showNewPrices: (changed) => showNewPrices(store, changed),
  startOver: () => {
    clearOldPrices(store);
    store.isCharged.value = false;
    store.lines.value = [];
  },
});

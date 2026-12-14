import { formatMoney } from "@lib/format/formatMoney";
import { showToast } from "@lib/ui/index";
import type { Customer, InvoiceType, PaymentMethodId, SaleLine } from "@shared/sell/types";
import { saveCharge } from "../api";
import type { SellStore } from "../createSellStore";
import { moveLines } from "./moveLines";

export interface ChargeActions {
  setInvoice: (invoice: InvoiceType) => void;
  setCustomer: (customer: Customer | null) => void;
  choosePayment: (id: PaymentMethodId) => void;
  charge: () => Promise<void>;
  startOver: () => void;
}

// RF-VE-03: the invoice follows the customer; a customer who cannot use the account drops it.
const setCustomer = (store: SellStore, customer: Customer | null): void => {
  store.customer.value = customer;
  store.invoice.value = customer ? customer.invoiceType : "B";
  const canUseAccount = Boolean(customer?.canUseAccount);
  if (store.paymentId.value === "account" && !canUseAccount) store.paymentId.value = "cash";
};

// RF-VE-04: the account needs a customer who can use it; without one, the seller picks it first.
const choosePayment = (store: SellStore, id: PaymentMethodId): void => {
  const customer = store.customer.value;
  if (id !== "account" || customer?.canUseAccount) {
    store.paymentId.value = id;
    return;
  }
  if (customer) showToast({ text: `«${customer.name}» no puede llevar a cuenta`, icon: "ban" });
  else store.customerPick.value = "account";
};

const undoCharge = (store: SellStore, lines: SaleLine[]): void =>
  moveLines(() => {
    store.lines.value = lines;
    showToast({ text: "Se anuló el cobro: la venta volvió a la pantalla", icon: "undo-2" });
  });

// CU-09 step 5: the sale is recorded and the screen is free for the next customer; undo brings it back.
const charge = async (store: SellStore): Promise<void> => {
  const total = store.total.value;
  const lines = store.lines.value;
  if (store.isCharging.value) return;
  store.isCharging.value = true;
  await saveCharge();
  store.isCharging.value = false;
  moveLines(() => {
    store.lines.value = [];
    setCustomer(store, null);
    showToast({
      text: `Cobrado · ${formatMoney(total)}`,
      isOk: true,
      onUndo: () => undoCharge(store, lines),
    });
  });
};

export const chargeActions = (store: SellStore): ChargeActions => ({
  setInvoice: (invoice) => (store.invoice.value = invoice),
  setCustomer: (customer) => setCustomer(store, customer),
  choosePayment: (id) => choosePayment(store, id),
  charge: () => charge(store),
  startOver: () =>
    moveLines(() => {
      store.isCharged.value = false;
      store.lines.value = [];
    }, true),
});

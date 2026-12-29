// CU-09 RF-PR-11 RF-PR-13: the invoice, the customer, the payment method and «Cobrar».
import { HttpError } from "@lib/http/HttpError";
import { countSaving } from "@modules/ui-kit/client/ui/Toast/countSaving";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { stoppedSaves } from "@modules/ui-kit/client/ui/Toast/stoppedSaves";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import type {
  ChargeSale,
  Customer,
  InvoiceType,
  PaymentMethodId,
  PriceCheck,
  PriceFacts,
} from "@shared/sell/types";
import { checkPrices, saveCharge } from "../api";
import type { Sell } from "../createSell";
import { isStillIt, sayItChanged, takeSale, type FailedCharge, type TakenSale } from "./takenSale";

export interface ChargeActions {
  setInvoice: (invoice: InvoiceType) => void;
  setCustomer: (customer: Customer | null) => void;
  choosePayment: (id: PaymentMethodId) => void;
  charge: () => Promise<void>;
  // RF-PR-13: the server answered «el precio cambió» with these products; the sale was not charged.
  showNewPrices: (changed: PriceFacts[]) => void;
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
const showNewPrices = (store: Sell, changed: PriceFacts[]): void => {
  const shown = new Map(store.lines.value.map((line) => [line.productId, store.unitPrice(line)]));
  const oldTotal = store.total.value;
  const byId = new Map(changed.map((product) => [product.id, product]));
  store.products.value = store.products.value.map((product) => ({ ...product, ...byId.get(product.id) }));
  const old: Record<string, number> = {};
  for (const line of store.lines.value) {
    const was = shown.get(line.productId);
    if (typeof was === "number" && was !== store.unitPrice(line)) old[line.productId] = was;
  }
  store.oldPrices.value = old;
  store.oldTotal.value = oldTotal;
};

// RF-PR-13: the products the server prices otherwise, or its signed approval of the prices shown, which the charge
// carries. Without its answer the charge goes on, and the server checks them again when it arrives; but a new
// version (RF-GE-04) keeps the sale on screen for «Actualizar».
const priceCheckOf = async (sale: ChargeSale): Promise<PriceCheck | null> => {
  try {
    return await checkPrices({ lines: sale.lines });
  } catch (error) {
    return error instanceof HttpError && error.kind === "oldVersion"
      ? null
      : { newPrices: [], approval: null };
  }
};

// CU-09 step 5, ADR-0027 §3: the screen is free for the next customer at once; the charge goes 5 s later, and
// «Deshacer» brings the sale back without sending it. If it fails, its notice keeps it (RF-GE-05).
const sendCharge = (store: Sell, { sale, failed }: TakenSale, approval: PriceCheck["approval"]): void => {
  const sent = approval === null ? sale : { ...sale, approval };
  const before = { lines: store.lines.value, customer: store.customer.value, invoice: store.invoice.value };
  const paymentId = store.paymentId.value;
  clearOldPrices(store);
  store.lines.value = [];
  setCustomer(store, null);
  sendWithUndo({
    toast: {
      text: `Cobrado · ${failed.money}`,
      isOk: true,
      undoneText: "Se anuló el cobro: la venta volvió a la pantalla",
    },
    send: (key) => saveCharge(sent, key),
    undo: () => {
      store.lines.value = before.lines;
      setCustomer(store, before.customer);
      store.invoice.value = before.invoice;
      store.paymentId.value = paymentId;
    },
    failedText: failed.text,
    savedText: `Se guardó el cobro de ${failed.money}`,
    kind: failed.kind,
  });
};

// The sale that stopped, until it is charged or another starts (S11 S-1).
const STOPPED = "sell.charge";
const stop = (store: Sell, { text, kind }: FailedCharge): void =>
  void stoppedSaves.set(STOPPED, { text, kind, isThere: () => store.lines.value.length > 0 });

// Whether the sale goes on: a new version keeps it for «Actualizar»; new prices, or a sale that changed, for «Cobrar» again.
const isReadyToGo = (store: Sell, taken: TakenSale, check: PriceCheck | null): check is PriceCheck => {
  if (check === null) return false;
  const { newPrices } = check;
  if (newPrices.length) showNewPrices(store, newPrices);
  else if (isStillIt(store, taken)) return true;
  else sayItChanged();
  return false;
};

const checkAndSend = async (store: Sell, taken: TakenSale): Promise<void> => {
  const who = whoIsIn.peek();
  const check = await priceCheckOf(taken.sale);
  store.isCharging.value = false;
  // They left meanwhile, knowing it: it is nobody's any more.
  if (whoIsIn.peek() !== who) return;
  if (!isReadyToGo(store, taken, check)) return stop(store, taken.failed);
  sendCharge(store, taken, check.approval);
};

// From the tap on, it is something not saved (S11 S-1).
const charge = async (store: Sell): Promise<void> => {
  if (store.isCharging.value) return;
  store.isCharging.value = true;
  stoppedSaves.delete(STOPPED);
  const taken = takeSale(store);
  await countSaving(taken.failed, checkAndSend(store, taken));
};

export const chargeActions = (store: Sell): ChargeActions => ({
  setInvoice: (invoice) => (store.invoice.value = invoice),
  setCustomer: (customer) => setCustomer(store, customer),
  choosePayment: (id) => choosePayment(store, id),
  charge: () => charge(store),
  showNewPrices: (changed) => showNewPrices(store, changed),
  startOver: () => {
    clearOldPrices(store);
    stoppedSaves.delete(STOPPED);
    store.isCharged.value = false;
    store.lines.value = [];
  },
});

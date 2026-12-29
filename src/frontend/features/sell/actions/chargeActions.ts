// CU-09 RF-PR-11 RF-PR-13: the invoice, the customer, the payment method and «Cobrar».
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { offlineSales } from "@domain/Offline/offlineSales";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { countSaving } from "@modules/ui-kit/client/ui/Toast/countSaving";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { stoppedSaves } from "@modules/ui-kit/client/ui/Toast/stoppedSaves";
import type {
  ChargeSale,
  Customer,
  InvoiceType,
  PaymentMethodId,
  PriceCheck,
  PriceFacts,
} from "@shared/sell/types";
import { saveCharge } from "../api";
import type { Sell } from "../createSell";
import { chargeTexts, type FailedCharge } from "./chargeTexts";
import { clearOldPrices } from "./clearOldPrices";
import { freeScreen } from "./freeScreen";
import { keepCharge } from "./keepCharge";
import { priceCheckOf } from "./priceCheckOf";
import { setCustomer } from "./setCustomer";

export interface ChargeActions {
  setInvoice: (invoice: InvoiceType) => void;
  setCustomer: (customer: Customer | null) => void;
  choosePayment: (id: PaymentMethodId) => void;
  charge: () => Promise<void>;
  // RF-PR-13: the server answered «el precio cambió» with these products; the sale was not charged.
  showNewPrices: (changed: PriceFacts[]) => void;
  startOver: () => void;
}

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

const chargeOf = (store: Sell): ChargeSale => ({
  lines: store.lines.value.map((line) => ({ ...line, unitPrice: store.unitPrice(line) as number })),
  paymentMethod: store.paymentId.value,
  invoiceType: store.invoice.value,
  customerId: store.customer.value?.id ?? null,
});

const failedOf = (store: Sell): FailedCharge => {
  const money = formatMoney(store.total.value);
  return { money, text: `No se pudo guardar el cobro de ${money}`, kind: "sale" };
};

// CU-09 step 5, ADR-0027 §3: the charge goes 5 s later, and «Deshacer» brings the sale back without sending it. If it fails,
// its notice keeps it (RF-GE-05).
const sendCharge = (store: Sell, sale: ChargeSale, failed: FailedCharge): void => {
  const putBack = freeScreen(store);
  sendWithUndo({ ...chargeTexts(failed), send: (key) => saveCharge(sale, key), undo: putBack });
};

// The sale that stopped, until it is charged or another starts (S11 S-1).
const STOPPED = "sell.charge";
const stop = (store: Sell, { text, kind }: FailedCharge): void =>
  void stoppedSaves.set(STOPPED, { text, kind, isThere: () => store.lines.value.length > 0 });

// Whether the sale goes on: a new version keeps it for «Actualizar»; new prices, for «Cobrar» again.
const isUnchanged = (store: Sell, check: PriceCheck | null): check is PriceCheck => {
  if (check?.newPrices.length) showNewPrices(store, check.newPrices);
  return check !== null && check.newPrices.length === 0;
};

// CU-25: by one way or the other, decided once for the whole of this sale. false: it stays on the screen.
const checkAndSend = async (store: Sell, failed: FailedCharge): Promise<boolean> => {
  const sale = chargeOf(store);
  const who = whoIsIn.peek();
  const isKept = await offlineSales.isReady();
  const check = await priceCheckOf(sale, isKept);
  // They left meanwhile, knowing it: it is nobody's any more.
  if (whoIsIn.peek() !== who) return true;
  if (!isUnchanged(store, check)) return false;
  if (isKept) return keepCharge(store, sale, failed);
  sendCharge(store, check.approval === null ? sale : { ...sale, approval: check.approval }, failed);
  return true;
};

const chargeOrStop = async (store: Sell, failed: FailedCharge): Promise<void> => {
  const isGone = await checkAndSend(store, failed);
  store.isCharging.value = false;
  if (!isGone) stop(store, failed);
};

// From the tap on, it is something not saved (S11 S-1).
const charge = async (store: Sell): Promise<void> => {
  if (store.isCharging.value) return;
  store.isCharging.value = true;
  stoppedSaves.delete(STOPPED);
  const failed = failedOf(store);
  await countSaving(failed, chargeOrStop(store, failed));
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

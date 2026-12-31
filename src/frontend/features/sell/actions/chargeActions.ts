// CU-09 RF-PR-11 RF-PR-13: the invoice, the customer, the payment method and «Cobrar».
import { whoIsIn } from "@domain/KeptForPerson/whoIsIn";
import { isCutHere } from "@domain/Offline/isCutHere";
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { offlineSales } from "@domain/Offline/offlineSales";
import { countSaving } from "@modules/ui-kit/client/ui/Toast/countSaving";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { stoppedSaves } from "@modules/ui-kit/client/ui/Toast/stoppedSaves";
import type { CustomerFields } from "@shared/customers/types";
import type { Customer, InvoiceType, PaymentMethodId, PriceCheck, PriceFacts } from "@shared/sell/types";
import { saveCharge } from "../api";
import type { CustomerPick, Sell } from "../createSell";
import { addCustomer } from "./addCustomer";
import { chargeTexts } from "./chargeTexts";
import { clearOldPrices } from "./clearOldPrices";
import { freeScreen } from "./freeScreen";
import { keepCharge } from "./keepCharge";
import { priceCheckOf } from "./priceCheckOf";
import { refuseCharge } from "./refuseCharge";
import { setCustomer } from "./setCustomer";
import { isStillIt, sayItChanged, takeSale, type FailedCharge, type TakenSale } from "./takenSale";

export interface ChargeActions {
  setInvoice: (invoice: InvoiceType) => void;
  setCustomer: (customer: Customer | null) => void;
  // RF-VE-04 RF-CC-01: a new one, saved and left chosen.
  addCustomer: (fields: CustomerFields, pick: CustomerPick) => Promise<void>;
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

// CU-09 step 5, ADR-0027 §3: the charge goes 5 s later, and «Deshacer» brings the sale back without sending it. If it fails,
// its notice keeps it (RF-GE-05).
const sendCharge = (store: Sell, { sale, failed }: TakenSale, approval: PriceCheck["approval"]): void => {
  const putBack = freeScreen(store);
  const sent = approval === null ? sale : { ...sale, approval };
  sendWithUndo({ ...chargeTexts(failed), send: (key) => saveCharge(sent, key), undo: putBack });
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

// RF-SC-07: in a cut, without this sign-in's key (somebody came in in another tab), nothing can keep it: said now, and not
// «Cobrado» first. The band follows the key that is there.
const refuseWithoutKey = (): false => {
  void offlineDevice.check();
  return refuseCharge("No se pudo guardar: anotala en papel");
};

// CU-25: by one way or the other, decided once for the whole of this sale. false: it stays on the screen.
const checkAndSend = async (store: Sell, taken: TakenSale): Promise<boolean> => {
  const who = whoIsIn.peek();
  const isKept = await offlineSales.isReady();
  const check = await priceCheckOf(taken.sale, isKept);
  // They left meanwhile, knowing it: it is nobody's any more.
  if (whoIsIn.peek() !== who) return true;
  if (!isReadyToGo(store, taken, check)) return false;
  if (isKept) return keepCharge(store, taken);
  if (isCutHere()) return refuseWithoutKey();
  sendCharge(store, taken, check.approval);
  return true;
};

const chargeOrStop = async (store: Sell, taken: TakenSale): Promise<void> => {
  const isGone = await checkAndSend(store, taken);
  store.isCharging.value = false;
  if (!isGone) stop(store, taken.failed);
};

// From the tap on, it is something not saved (S11 S-1).
const charge = async (store: Sell): Promise<void> => {
  if (store.isCharging.value) return;
  store.isCharging.value = true;
  stoppedSaves.delete(STOPPED);
  const taken = takeSale(store);
  await countSaving(taken.failed, chargeOrStop(store, taken));
};

export const chargeActions = (store: Sell): ChargeActions => ({
  setInvoice: (invoice) => (store.invoice.value = invoice),
  setCustomer: (customer) => setCustomer(store, customer),
  addCustomer: (fields, pick) => addCustomer(store, fields, pick),
  choosePayment: (id) => choosePayment(store, id),
  charge: () => charge(store),
  showNewPrices: (changed) => showNewPrices(store, changed),
  startOver: () => {
    clearOldPrices(store);
    stoppedSaves.delete(STOPPED);
    store.saleRef.value = Symbol("sale");
    store.isCharged.value = false;
    store.lines.value = [];
  },
});

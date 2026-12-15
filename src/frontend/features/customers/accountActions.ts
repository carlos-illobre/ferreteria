import { formatMoney } from "@lib/format/formatMoney";
import { viewTransition } from "@lib/motion/viewTransition";
import { showToast } from "@lib/ui/index";
import type { CustomerAccount, CustomerFields } from "@shared/customers/types";
import { saveAccount, savePayment, today } from "./api";
import type { Account } from "./createAccount";

export interface AccountActions {
  // RF-CC-03, RF-CC-05: all or part of the debt, oldest purchases first; «Deshacer» brings it back.
  pay: () => Promise<void>;
  // RF-CC-06: no more on account; the history stays.
  toggleBlock: () => void;
  saveDetails: (fields: CustomerFields) => void;
  toggleLine: (index: number) => void;
}

// The account changes in a View Transition: the lines paid leave and the others slide up.
const show = (store: Account, next: CustomerAccount): void =>
  viewTransition(
    () => {
      store.account.value = next;
      store.amount.value = store.debt.value;
      store.openLine.value = null;
    },
    { types: ["rows"] },
  );

const restore = async (store: Account, before: CustomerAccount, text: string): Promise<void> => {
  show(store, await saveAccount(before));
  showToast({ text, icon: "undo-2" });
};

const pay = async (store: Account): Promise<void> => {
  const amount = Math.min(store.amount.value ?? 0, store.debt.value);
  if (store.isCharging.value || amount <= 0) return;
  const before = store.account.value;
  store.isCharging.value = true;
  const after = await savePayment(before, { amount, method: store.method.value });
  store.isCharging.value = false;
  store.isPaying.value = false;
  show(store, after);
  const left = store.debt.value;
  showToast({
    text: left
      ? `Se cobró ${formatMoney(amount)} · le queda debiendo ${formatMoney(left)}`
      : "Se cobró · está al día",
    isOk: true,
    onUndo: () => void restore(store, before, "Se anuló el cobro: vuelve a deber lo de antes"),
  });
};

const setBlocked = async (store: Account, isBlocked: boolean): Promise<void> => {
  const account = store.account.value;
  const customer = { ...account.customer, isBlocked };
  store.account.value = await saveAccount({ ...account, customer, blockedSince: isBlocked ? today : null });
};

const toggleBlock = (store: Account): void => {
  const was = store.account.value.customer.isBlocked;
  void setBlocked(store, !was);
  showToast({
    text: was
      ? "Cliente desbloqueado: puede volver a llevar a cuenta"
      : "Cliente bloqueado: no puede llevar más a cuenta",
    icon: was ? "circle-check" : "ban",
    onUndo: () => void setBlocked(store, was),
  });
};

const saveDetails = async (store: Account, fields: CustomerFields): Promise<void> => {
  const before = store.account.value;
  store.account.value = await saveAccount({ ...before, customer: { ...before.customer, ...fields } });
  showToast({
    text: "Se guardaron los datos",
    isOk: true,
    onUndo: () => void restore(store, before, "Volvieron los datos de antes"),
  });
};

export const accountActions = (store: Account): AccountActions => ({
  pay: () => pay(store),
  toggleBlock: () => toggleBlock(store),
  saveDetails: (fields) => void saveDetails(store, fields),
  toggleLine: (index) => (store.openLine.value = store.openLine.value === index ? null : index),
});

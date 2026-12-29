// CU-14 RF-CC-03 RF-CC-05 RF-GE-05: charging an account: shown at once and sent 5 s later unless «Deshacer» (ADR-0027 §3).
// Never more than what is owed: if that went down since the screen asked, nothing is charged and it asks again.
import { noticeRefused } from "@domain/RefusedSave/noticeRefused";
import { refusedAs } from "@domain/RefusedSave/refusedAs";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { accountDebt } from "@shared/customers/accountDebt";
import { isMoreThanOwed } from "@shared/customers/isMoreThanOwed";
import { payAccount } from "@shared/customers/payAccount";
import type { AccountPaymentMethod, CustomerAccount, CustomerData } from "@shared/customers/types";
import { getCustomerData, savePayment } from "./api";
import type { Account } from "./createAccount";

interface Payment {
  amount: number;
  method: AccountPaymentMethod;
}

// The account changes: the lines paid leave; lines back with «Deshacer» come in with the row-entry animation.
const show = (store: Account, next: CustomerAccount): void => {
  store.account.value = next;
  store.amount.value = store.debt.value;
  store.openLine.value = null;
};

const freshOf = (store: Account): Promise<CustomerData | null> =>
  getCustomerData(store.account.value.customer.id).catch(() => null);

interface Changed {
  fresh: CustomerData;
  written: Payment;
  onSeen?: () => void;
}

// The new debt, with the payment as it was written.
const askAgain = (store: Account, { fresh, written, onSeen }: Changed): void => {
  store.products.value = fresh.products;
  show(store, fresh.account);
  store.amount.value = written.amount;
  store.method.value = written.method;
  store.isPaying.value = true;
  store.debtChanged.value = onSeen ? { onSeen } : {};
};

const send = (store: Account, payment: Payment): void => {
  const { amount, method } = payment;
  const before = store.account.value;
  const texts = {
    failedText: `No se pudo guardar el cobro de ${formatMoney(amount)}`,
    savedText: `Se guardó el cobro de ${formatMoney(amount)}`,
  };
  store.isPaying.value = false;
  store.debtChanged.value = null;
  show(store, payAccount(before, store.products.value, { ...payment, date: store.today }));
  const left = store.debt.value;
  let isRefused = false;
  const save = (key: string) => savePayment(before.customer.id, { amount, method }, key);
  const saveOrAsk = async (key: string): Promise<void> => {
    try {
      await save(key);
    } catch (error) {
      const refused = refusedAs(error, ["debt_changed", "nothing_owed"]);
      if (!refused) throw error;
      isRefused = true;
      show(store, before);
      const hide = noticeRefused({ ...texts, because: "cambió lo que debe", send: save });
      const fresh = await freshOf(store);
      if (fresh) askAgain(store, { fresh, written: payment, onSeen: hide });
      throw refused;
    }
  };
  sendWithUndo({
    toast: {
      text: left
        ? `Se cobró ${formatMoney(amount)} · le queda debiendo ${formatMoney(left)}`
        : "Se cobró · está al día",
      isOk: true,
      undoneText: "Se anuló el cobro: vuelve a deber lo de antes",
    },
    send: saveOrAsk,
    // Refused, the screen already asks again.
    undo: () => (isRefused ? undefined : show(store, before)),
    ...texts,
  });
};

const isSamePayment = (store: Account, { amount, method }: Payment): boolean =>
  store.amount.value === amount && store.method.value === method;

// Whether it is still owed, asked before charging. Without an answer it goes on: the server checks it again.
const isStillOwed = async (store: Account, payment: Payment): Promise<boolean> => {
  const fresh = await freshOf(store);
  if (!fresh || !isMoreThanOwed(payment.amount, accountDebt(fresh.account, fresh.products))) return true;
  askAgain(store, { fresh, written: payment });
  return false;
};

const writtenIn = ({ amount, method }: Account): Payment => ({
  amount: amount.value ?? 0,
  method: method.value,
});

// More than what is owed is only what was written before it changed: its notice asks to correct it.
const canCharge = ({ debt, isAsking }: Account, { amount }: Payment): boolean =>
  amount > 0 && debt.value > 0 && !isAsking.value && !isMoreThanOwed(amount, debt.value);

export const payAccountDebt = async (store: Account): Promise<void> => {
  const payment = writtenIn(store);
  if (!canCharge(store, payment)) return;
  const wasPaying = store.isPaying.value;
  store.isAsking.value = true;
  const isOwed = await isStillOwed(store, payment);
  store.isAsking.value = false;
  // Closed or written again meanwhile, nothing.
  const isSame = store.isPaying.value === wasPaying && isSamePayment(store, payment);
  if (isOwed && isSame) send(store, payment);
};

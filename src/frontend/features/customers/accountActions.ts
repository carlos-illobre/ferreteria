// CU-14 RF-CC-01 RF-CC-03 RF-CC-05 RF-CC-06 RF-GE-05 RNF-08: what the seller does in Cliente. Charging is in
// accountPayment.ts; blocking and the details are values, saved at once, and
// «Deshacer» saves the ones before (ADR-0027 §2). What fails to save stays in a notice with «Reintentar».
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { saveWithUndo } from "@modules/ui-kit/client/ui/Toast/saveWithUndo";
import { initialsOf } from "@shared/customers/initialsOf";
import type { CustomerFields } from "@shared/customers/types";
import { payAccountDebt } from "./accountPayment";
import { fieldsOf } from "./accountText";
import { saveBlocked, saveCustomerDetails } from "./api";
import type { Account } from "./createAccount";

export interface AccountActions {
  // RF-CC-03, RF-CC-05: all or part of the debt, oldest purchases first; «Deshacer» brings it back.
  pay: () => void;
  // RF-CC-06: no more on account; the history stays.
  toggleBlock: () => void;
  saveDetails: (fields: CustomerFields) => void;
  toggleLine: (index: number) => void;
}

const setBlocked = (store: Account, isBlocked: boolean): void => {
  const account = store.account.value;
  const blockedSince = isBlocked ? store.today : null;
  store.account.value = { ...account, customer: { ...account.customer, isBlocked }, blockedSince };
  const what = isBlocked ? "bloquear" : "desbloquear";
  void saveOrRetry((key) => saveBlocked(account.customer.id, isBlocked, key), {
    text: `No se pudo ${what} al cliente`,
    retriedText: isBlocked ? "Se bloqueó al cliente" : "Se desbloqueó al cliente",
  });
};

const toggleBlock = (store: Account): void => {
  const was = store.account.value.customer.isBlocked;
  saveWithUndo({
    save: (isBlocked) => setBlocked(store, isBlocked),
    before: was,
    after: !was,
    text: was
      ? "Cliente desbloqueado: puede volver a llevar a cuenta"
      : "Cliente bloqueado: no puede llevar más a cuenta",
    icon: was ? "circle-check" : "ban",
  });
};

// The logo picked shows at once; once saved, it is the server's file.
const putDetails = (store: Account, fields: CustomerFields): void => {
  const id = store.account.value.customer.id;
  const customer = { ...store.account.value.customer, ...fields, initials: initialsOf(fields.name) };
  store.account.value = { ...store.account.value, customer };
  void saveOrRetry(
    async (key) => {
      const { logoUrl } = (await saveCustomerDetails(id, fields, key)).customer;
      const now = store.account.value;
      store.account.value = { ...now, customer: { ...now.customer, logoUrl } };
    },
    { text: `No se pudieron guardar los datos de «${fields.name}»`, retriedText: "Se guardaron los datos" },
  );
};

const saveDetails = (store: Account, fields: CustomerFields): void => {
  saveWithUndo({
    save: (value) => putDetails(store, value),
    before: fieldsOf(store.account.value.customer),
    after: fields,
    text: "Se guardaron los datos",
    isOk: true,
    undoneText: "Volvieron los datos de antes",
  });
};

export const accountActions = (store: Account): AccountActions => ({
  pay: () => void payAccountDebt(store),
  toggleBlock: () => toggleBlock(store),
  saveDetails: (fields) => saveDetails(store, fields),
  toggleLine: (index) => (store.openLine.value = store.openLine.value === index ? null : index),
});

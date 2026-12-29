// CU-14: the store of Cliente: the account's lines, what is owed and paid, and the payment being written.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { accountDebt } from "@shared/customers/accountDebt";
import { accountPurchases } from "@shared/customers/accountPurchases";
import type { PurchaseDebt } from "@shared/customers/imputePayment";
import type {
  AccountPaymentMethod,
  AccountProduct,
  CustomerAccount,
  CustomerData,
} from "@shared/customers/types";

export type AccountView = "owe" | "paid";

export interface Account {
  products: Signal<AccountProduct[]>;
  // Today, as the account writes its dates (a block starts today).
  today: string;
  account: Signal<CustomerAccount>;
  view: Signal<AccountView>;
  // The line whose price is explained: under its row on the computer, in a sheet on the phone.
  openLine: Signal<number | null>;
  // What the customer pays: all they owe until the seller types a part (null: nothing typed).
  amount: Signal<number | null>;
  method: Signal<AccountPaymentMethod>;
  isPaying: Signal<boolean>;
  // While the debt is asked again before charging.
  isAsking: Signal<boolean>;
  // What is owed went down since the payment was written; its notice goes away once this is seen.
  debtChanged: Signal<{ onSeen?: () => void } | null>;
  isEditing: Signal<boolean>;
  debt: ReadonlySignal<number>;
  purchases: ReadonlySignal<PurchaseDebt[]>;
}

export const createAccount = (data: CustomerData): Account => {
  const account = signal(data.account);
  const products = signal(data.products);
  const debt = computed(() => accountDebt(account.value, products.value));
  return {
    products,
    today: data.today,
    account,
    view: signal<AccountView>("owe"),
    openLine: signal(null),
    amount: signal(debt.value),
    method: signal<AccountPaymentMethod>("cash"),
    isPaying: signal(false),
    isAsking: signal(false),
    debtChanged: signal(null),
    isEditing: signal(false),
    debt,
    purchases: computed(() => accountPurchases(account.value, products.value)),
  };
};

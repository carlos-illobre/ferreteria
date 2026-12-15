import { devCase } from "@lib/dev/devCase";
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import { products } from "@domain/mocks/products";
import { today as mockToday } from "@domain/mocks/today";
import { accountDebt } from "@shared/customers/accountDebt";
import { payAccount, type AccountPay } from "@shared/customers/payAccount";
import type { CustomerAccount, CustomerFields, CustomerSummary } from "@shared/customers/types";
import type { Product } from "@shared/sell/types";
import { collectedByMonth } from "./mocks/collectedByMonth";
import { customerAccounts } from "./mocks/customerAccounts";

export interface MonthCollected {
  month: string;
  amount: number;
}

export interface CustomersData {
  customers: CustomerSummary[];
  collected: MonthCollected[];
  // What the search opens with.
  query: string;
}

export interface CustomerData {
  account: CustomerAccount;
  products: Product[];
  // Today, as the accounts write their dates («11/12»): a block starts today.
  today: string;
}

// The day of the mocks, as the accounts write their dates («2026-12-11» → «11/12»): the backend dates
// the payments and blocks.
const today = `${mockToday.slice(8, 10)}/${mockToday.slice(5, 7)}`;

// ?case= (development only) picks each case of the mockup's «Estados» panels: Clientes «empty» and
// «search», Cliente «clear» and «blocked».
const accountOfCase = (account: CustomerAccount): CustomerAccount => {
  if (devCase() === "clear") return { ...account, lines: [], paidInPart: {} };
  if (devCase() !== "blocked") return account;
  return { ...account, customer: { ...account.customer, isBlocked: true }, blockedSince: "01/12" };
};

// Mock data until the backend exists, kept while the app is open so both screens see the changes.
const store = keptMock(() => (devCase() === "empty" ? [] : customerAccounts.map(accountOfCase)));
const accounts = (): CustomerAccount[] => store.get();

const withDebt = (account: CustomerAccount): CustomerAccount => ({
  ...account,
  customer: { ...account.customer, debt: accountDebt(account, products) },
});

export const saveAccount = async (account: CustomerAccount): Promise<CustomerAccount> => {
  const saved = withDebt(account);
  store.set(accounts().map((each) => (each.customer.id === saved.customer.id ? saved : each)));
  return saved;
};

export const getCustomersData = async (): Promise<CustomersData> => ({
  customers: accounts().map((account) => withDebt(account).customer),
  collected: collectedByMonth,
  query: devCase() === "search" ? "Martínez" : "",
});

export const getCustomerData = async (id: string): Promise<CustomerData | null> => {
  const account = accounts().find(({ customer }) => customer.id === id);
  return account ? { account: withDebt(account), products, today } : null;
};

// Two letters for the avatar: the first of the first two words.
const initialsOf = (name: string): string =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");

const newAccount = (fields: CustomerFields): CustomerAccount => ({
  customer: {
    ...fields,
    id: `c${accounts().length + 1}-${Date.now()}`,
    initials: initialsOf(fields.name),
    isBlocked: false,
    debt: 0,
    lastPurchase: "Todavía no compró",
    daysWithoutPaying: null,
  },
  lines: [],
  payments: [],
  paidInPart: {},
  blockedSince: null,
});

// A new customer goes first in the list; returns it with its id.
export const saveCustomer = async (fields: CustomerFields): Promise<CustomerSummary> => {
  const account = newAccount(fields);
  store.set([account, ...accounts()]);
  return account.customer;
};

export const deleteCustomer = async (id: string): Promise<void> => {
  store.set(accounts().filter(({ customer }) => customer.id !== id));
};

// The payment is recorded (the wait of a real one) and the account comes back paid (RF-CC-03).
export const savePayment = async (
  account: CustomerAccount,
  pay: Omit<AccountPay, "date">,
): Promise<CustomerAccount> => {
  await mockDelay(900);
  return saveAccount(payAccount(account, products, { ...pay, date: today }));
};

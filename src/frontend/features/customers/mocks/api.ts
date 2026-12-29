// The mock backend (ADR-0046): the same exports as api.ts, for `pnpm dev`, the stores' tests and the visual tests.
import { keptMock } from "@lib/dev/keptMock";
import { products } from "@domain/mocks/products";
import { today as mockToday } from "@domain/mocks/today";
import { accountDebt } from "@shared/customers/accountDebt";
import { initialsOf } from "@shared/customers/initialsOf";
import { payAccount } from "@shared/customers/payAccount";
import type {
  AccountPaymentMethod,
  CustomerAccount,
  CustomerData,
  CustomerFields,
  CustomersData,
  CustomerSummary,
} from "@shared/customers/types";
import { collectedByMonth } from "./collectedByMonth";
import { customerAccounts } from "./customerAccounts";

// The day of the mocks, as the accounts write their dates («2026-12-11» → «11/12»).
const today = `${mockToday.slice(8, 10)}/${mockToday.slice(5, 7)}`;

// Kept while the app is open so both screens see the changes.
const store = keptMock(() => [...customerAccounts]);
const accounts = (): CustomerAccount[] => store.get();

const withDebt = (account: CustomerAccount): CustomerAccount => ({
  ...account,
  customer: { ...account.customer, debt: accountDebt(account, products) },
});

const accountOf = (id: string): CustomerAccount =>
  accounts().find(({ customer }) => customer.id === id) as CustomerAccount;

const saved = (account: CustomerAccount): CustomerAccount => {
  store.set(accounts().map((each) => (each.customer.id === account.customer.id ? account : each)));
  return withDebt(account);
};

export const getCustomersData = async (): Promise<CustomersData> => ({
  customers: accounts().map((account) => withDebt(account).customer),
  collected: collectedByMonth,
});

export const getCustomerData = async (id: string): Promise<CustomerData | null> => {
  const account = accounts().find(({ customer }) => customer.id === id);
  return account ? { account: withDebt(account), products, today } : null;
};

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

export const saveCustomer: (fields: CustomerFields, key: string) => Promise<CustomerSummary> = async (
  fields,
) => {
  const account = newAccount(fields);
  store.set([account, ...accounts()]);
  return account.customer;
};

export const deleteCustomer: (customerId: string, key: string) => Promise<unknown> = async (customerId) => {
  store.set(accounts().filter(({ customer }) => customer.id !== customerId));
  return { customerId };
};

export const saveCustomerDetails = async (
  customerId: string,
  fields: CustomerFields,
): Promise<CustomerAccount> => {
  const account = accountOf(customerId);
  return saved({
    ...account,
    customer: { ...account.customer, ...fields, initials: initialsOf(fields.name) },
  });
};

export const saveBlocked = async (customerId: string, isBlocked: boolean): Promise<CustomerAccount> => {
  const account = accountOf(customerId);
  const blockedSince = isBlocked ? (account.blockedSince ?? today) : null;
  return saved({ ...account, customer: { ...account.customer, isBlocked }, blockedSince });
};

export const savePayment: (
  customerId: string,
  pay: { amount: number; method: AccountPaymentMethod },
  key: string,
) => Promise<CustomerAccount> = async (customerId, pay) =>
  saved(payAccount(accountOf(customerId), products, { ...pay, date: today }));

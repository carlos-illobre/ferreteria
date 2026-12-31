// The mock backend (ADR-0046): the same exports as api.ts, for `pnpm dev`, the stores' tests and the visual tests.
import { customerStore } from "@domain/mocks/customerStore";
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
} from "@shared/customers/types";
import { collectedByMonth } from "./collectedByMonth";

// The day of the mocks, as the accounts write their dates («2026-12-11» → «11/12»).
const today = `${mockToday.slice(8, 10)}/${mockToday.slice(5, 7)}`;

const store = customerStore;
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

export const saveCustomerDetails: (
  customerId: string,
  fields: CustomerFields,
  key: string,
) => Promise<CustomerAccount> = async (customerId, fields) => {
  const account = accountOf(customerId);
  return saved({
    ...account,
    customer: { ...account.customer, ...fields, initials: initialsOf(fields.name) },
  });
};

export const saveBlocked: (
  customerId: string,
  isBlocked: boolean,
  key: string,
) => Promise<CustomerAccount> = async (customerId, isBlocked) => {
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

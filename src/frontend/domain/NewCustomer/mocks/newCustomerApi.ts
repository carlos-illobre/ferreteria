// The mock backend (ADR-0046) of a new customer: the same exports as newCustomerApi.ts.
import { customerStore } from "@domain/mocks/customerStore";
import { initialsOf } from "@shared/customers/initialsOf";
import type { CustomerAccount, CustomerFields, CustomerSent, CustomerSummary } from "@shared/customers/types";

const newAccount = (fields: CustomerFields): CustomerAccount => ({
  customer: {
    ...fields,
    id: `c${customerStore.get().length + 1}-${Date.now()}`,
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

export const customerSentOf = async ({ logoUrl, ...fields }: CustomerFields): Promise<CustomerSent> => ({
  ...fields,
  logo: logoUrl,
});

export const saveCustomer: (fields: CustomerFields, key: string) => Promise<CustomerSummary> = async (
  fields,
) => {
  const account = newAccount(fields);
  customerStore.set([account, ...customerStore.get()]);
  return account.customer;
};

export const deleteCustomer: (customerId: string, key: string) => Promise<unknown> = async (customerId) => {
  customerStore.set(customerStore.get().filter(({ customer }) => customer.id !== customerId));
  return { customerId };
};

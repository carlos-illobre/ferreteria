import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import type { CustomerSummary } from "@shared/customers/types";
import type { CustomersData } from "./api";
import { filterCustomers, type CustomerFilter } from "./filterCustomers";

export interface Customers {
  data: CustomersData;
  customers: Signal<CustomerSummary[]>;
  query: Signal<string>;
  filter: Signal<CustomerFilter>;
  isAdding: Signal<boolean>;
  shown: ReadonlySignal<CustomerSummary[]>;
}

// The screen remembers its search while the app is open: back from a customer, it is as it was left.
let kept: Pick<Customers, "query" | "filter"> | null = null;

export const createCustomers = (data: CustomersData): Customers => {
  kept ??= { query: signal(data.query), filter: signal<CustomerFilter>("all") };
  const customers = signal(data.customers);
  const { query, filter } = kept;
  return {
    data,
    customers,
    ...kept,
    isAdding: signal(false),
    shown: computed(() => filterCustomers(customers.value, filter.value, query.value)),
  };
};

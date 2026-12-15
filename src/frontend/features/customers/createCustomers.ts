import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { viewTransition } from "@lib/motion/viewTransition";
import type { CustomerSummary } from "@shared/customers/types";
import type { CustomersData } from "./api";
import { filterCustomers, type CustomerFilter } from "./filterCustomers";

export interface Customers {
  data: CustomersData;
  customers: Signal<CustomerSummary[]>;
  query: Signal<string>;
  filter: Signal<CustomerFilter>;
  // The last one opened: going back, the title flies into its name.
  openId: Signal<string | null>;
  isAdding: Signal<boolean>;
  shown: ReadonlySignal<CustomerSummary[]>;
}

// The screen remembers its search while the app is open: back from a customer, it is as it was left.
let kept: Pick<Customers, "query" | "filter" | "openId"> | null = null;

export const createCustomers = (data: CustomersData): Customers => {
  kept ??= { query: signal(data.query), filter: signal<CustomerFilter>("all"), openId: signal(null) };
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

// Filtering or adding, the rows that stay slide to their place and the others fade (T10: as Productos).
export const moveRows = (update: () => void): void => viewTransition(update, { types: ["rows"] });

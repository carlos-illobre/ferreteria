// CU-14
// RF-CC-02, RF-CC-07: by name (accents and case aside), and by those who owe or are blocked.
import { hasWords } from "@modules/es-ar/shared/hasWords";
import type { CustomerSummary } from "@shared/customers/types";

export type CustomerFilter = "all" | "debt" | "blocked";

export const customerFilters: { value: CustomerFilter; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "debt", label: "Deben" },
  { value: "blocked", label: "Bloqueados" },
];

const matchesFilter = (customer: CustomerSummary, filter: CustomerFilter): boolean =>
  filter === "all" || (filter === "debt" ? customer.debt > 0 : customer.isBlocked);

export const filterCustomers = (
  customers: CustomerSummary[],
  filter: CustomerFilter,
  query: string,
): CustomerSummary[] =>
  customers.filter((customer) => matchesFilter(customer, filter) && hasWords(customer.name, query));

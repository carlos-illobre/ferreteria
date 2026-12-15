import { showToast } from "@lib/ui/index";
import type { CustomerFields } from "@shared/customers/types";
import { deleteCustomer, saveCustomer } from "./api";
import type { Customers } from "./createCustomers";
import type { CustomerFilter } from "./filterCustomers";

export interface CustomersActions {
  search: (query: string) => void;
  pickFilter: (filter: CustomerFilter) => void;
  // RF-CC-01: the new customer comes in first; «Deshacer» takes it out.
  add: (fields: CustomerFields) => Promise<void>;
}

const remove = async (customers: Customers, id: string): Promise<void> => {
  await deleteCustomer(id);
  customers.customers.value = customers.customers.value.filter((each) => each.id !== id);
};

export const customersActions = (customers: Customers): CustomersActions => ({
  search: (query) => (customers.query.value = query),
  pickFilter: (filter) => (customers.filter.value = filter),
  add: async (fields) => {
    const customer = await saveCustomer(fields);
    // It springs in at the top (lib row-entry animation for a row added later).
    customers.customers.value = [customer, ...customers.customers.value];
    customers.query.value = "";
    customers.filter.value = "all";
    showToast({
      text: "Se cargó el cliente",
      isOk: true,
      onUndo: () => void remove(customers, customer.id),
      undoneText: "Se sacó el cliente nuevo",
    });
  },
});

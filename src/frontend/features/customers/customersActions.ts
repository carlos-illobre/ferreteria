// CU-14 RF-CC-01 RF-CC-02 RF-CC-07 RF-GE-05 RNF-08: what the seller does in Clientes: search, filter and add a
// customer. A new one shows once saved, first in the list; «Deshacer» takes it away. If it cannot be saved, the
// notice keeps what was typed and «Reintentar» saves it.
import { saveOrRetry } from "@modules/ui-kit/client/ui/Toast/saveOrRetry";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { CustomerFields, CustomerSummary } from "@shared/customers/types";
import { deleteCustomer, saveCustomer } from "@domain/NewCustomer/newCustomerApi";
import type { Customers } from "./createCustomers";
import type { CustomerFilter } from "./filterCustomers";

export interface CustomersActions {
  search: (query: string) => void;
  pickFilter: (filter: CustomerFilter) => void;
  // RF-CC-01: the new customer comes in first; «Deshacer» takes it out.
  add: (fields: CustomerFields) => Promise<void>;
}

const remove = (customers: Customers, id: string): void => {
  customers.customers.value = customers.customers.value.filter((each) => each.id !== id);
  void saveOrRetry((key) => deleteCustomer(id, key), {
    text: "No se pudo sacar el cliente nuevo",
    retriedText: "Se sacó el cliente nuevo",
  });
};

// It springs in at the top (lib row-entry animation for a row added later).
const insert = (customers: Customers, customer: CustomerSummary): void => {
  customers.customers.value = [customer, ...customers.customers.value];
  customers.query.value = "";
  customers.filter.value = "all";
};

const add = async (customers: Customers, fields: CustomerFields): Promise<void> => {
  const key = crypto.randomUUID();
  const saved: { customer?: CustomerSummary } = {};
  const save = async (): Promise<void> => {
    const customer = await saveCustomer(fields, key);
    insert(customers, customer);
    saved.customer ??= customer;
  };
  await saveOrRetry(save, {
    text: `No se pudo guardar «${fields.name}»`,
    retriedText: "Se cargó el cliente",
  });
  // Saved at the first try: «Deshacer» is offered; after «Reintentar», the notice already said it.
  const { customer } = saved;
  if (customer)
    showToast({
      text: "Se cargó el cliente",
      isOk: true,
      onUndo: () => remove(customers, customer.id),
      undoneText: "Se sacó el cliente nuevo",
    });
};

export const customersActions = (customers: Customers): CustomersActions => ({
  search: (query) => (customers.query.value = query),
  pickFilter: (filter) => (customers.filter.value = filter),
  add: (fields) => add(customers, fields),
});

// CU-14 RF-CC-01 RF-CC-02 RF-CC-04 RF-CC-06 RF-CC-07 RF-VE-03
import type { JSX } from "preact";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { NewCustomerForm } from "@domain/NewCustomer/NewCustomerForm";
import { getCustomersData } from "./api";
import { CustomersDesktop } from "./components/CustomersDesktop";
import { CustomersPhone } from "./components/CustomersPhone";
import { createCustomers } from "./createCustomers";
import { customersActions } from "./customersActions";
import { CustomersContext, type CustomersStore } from "./CustomersContext";
import { useCustomers } from "./useCustomers";

const NewCustomer = (): JSX.Element | null => {
  const customers = useCustomers();
  if (!customers.isAdding.value) return null;
  const name = customers.shown.value.length ? "" : customers.query.value.trim();
  return (
    <NewCustomerForm
      name={name}
      onSave={(fields) => void customers.add(fields)}
      onClose={() => (customers.isAdding.value = false)}
    />
  );
};

const loadCustomers = async (): Promise<CustomersStore> => {
  const store = createCustomers(await getCustomersData());
  return { ...store, ...customersActions(store) };
};

// Clientes: find an account customer, see how much they owe and open them.
export const CustomersScreen = (): JSX.Element | null => {
  // Before the paint: coming back from a customer, the data is in before the View Transition captures
  // the screen, so the title can fly into the customer's name.
  const customers = useLoaded(loadCustomers, [], { isBeforePaint: true });
  const isPhone = useViewport().isPhone.value;
  if (!customers) return null;
  return (
    <CustomersContext.Provider value={customers}>
      {isPhone ? <CustomersPhone /> : <CustomersDesktop />}
      <NewCustomer />
    </CustomersContext.Provider>
  );
};

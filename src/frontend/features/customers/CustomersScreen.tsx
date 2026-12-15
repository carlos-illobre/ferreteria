// CU-14 RF-CC-01 RF-CC-02 RF-CC-04 RF-CC-06 RF-CC-07 RF-VE-03
import type { JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { useViewport } from "@lib/ui/index";
import { CustomerForm } from "@domain/CustomerForm/CustomerForm";
import type { CustomerFields } from "@shared/customers/types";
import { getCustomersData } from "./api";
import { CustomersDesktop } from "./components/CustomersDesktop";
import { CustomersPhone } from "./components/CustomersPhone";
import { createCustomers } from "./createCustomers";
import { customersActions } from "./customersActions";
import { CustomersContext, type CustomersStore } from "./CustomersContext";
import { useCustomers } from "./useCustomers";

// Coming from a search that found nothing, the form starts with what was searched.
const blankOf = (name: string): CustomerFields => ({
  name,
  description: "",
  logoUrl: null,
  invoiceType: "B",
  cuit: null,
  canUseAccount: true,
});

const NewCustomer = (): JSX.Element | null => {
  const customers = useCustomers();
  if (!customers.isAdding.value) return null;
  const name = customers.shown.value.length ? "" : customers.query.value.trim();
  return (
    <CustomerForm
      title="Nuevo cliente"
      subtitle="Para venderle con su factura o a cuenta"
      value={blankOf(name)}
      onSave={(fields) => void customers.add(fields)}
      onClose={() => (customers.isAdding.value = false)}
    />
  );
};

// Clientes: find an account customer, see how much they owe and open them.
export const CustomersScreen = (): JSX.Element | null => {
  const [customers, setCustomers] = useState<CustomersStore | null>(null);
  const isPhone = useViewport().isPhone.value;
  // A layout effect: coming back from a customer, the data is in before the View Transition captures
  // the screen, so the title can fly into the customer's name.
  useLayoutEffect(() => {
    void getCustomersData().then((data) => {
      const store = createCustomers(data);
      setCustomers({ ...store, ...customersActions(store) });
    });
  }, []);
  if (!customers) return null;
  return (
    <CustomersContext.Provider value={customers}>
      {isPhone ? <CustomersPhone /> : <CustomersDesktop />}
      <NewCustomer />
    </CustomersContext.Provider>
  );
};

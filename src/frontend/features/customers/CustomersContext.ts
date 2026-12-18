// CU-14
// The customers and their filters, for every piece of Clientes (read it with useCustomers).
import { createContext } from "preact";
import type { CustomersActions } from "./customersActions";
import type { Customers } from "./createCustomers";

export type CustomersStore = Customers & CustomersActions;

export const CustomersContext = createContext<CustomersStore | null>(null);

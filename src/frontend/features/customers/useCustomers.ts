import { useContext } from "preact/hooks";
import { CustomersContext, type CustomersStore } from "./CustomersContext";

export const useCustomers = (): CustomersStore => useContext(CustomersContext) as CustomersStore;

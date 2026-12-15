import { useStore } from "@lib/store/useStore";
import { CustomersContext, type CustomersStore } from "./CustomersContext";

export const useCustomers = (): CustomersStore => useStore(CustomersContext);

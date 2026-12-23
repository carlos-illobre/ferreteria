// CU-14: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { CustomersContext, type CustomersStore } from "./CustomersContext";

export const useCustomers = (): CustomersStore => useStore(CustomersContext);

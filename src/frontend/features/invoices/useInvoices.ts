// CU-15: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { InvoicesContext, type InvoicesStore } from "./InvoicesContext";

export const useInvoices = (): InvoicesStore => useStore(InvoicesContext);

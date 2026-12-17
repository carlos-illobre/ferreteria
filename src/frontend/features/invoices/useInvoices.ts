// CU-15: the screen's store, read by any of its pieces.
import { useStore } from "@lib/store/useStore";
import { InvoicesContext, type InvoicesStore } from "./InvoicesContext";

export const useInvoices = (): InvoicesStore => useStore(InvoicesContext);

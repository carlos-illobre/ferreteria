import { useStore } from "@lib/store/useStore";
import { InvoicesContext, type InvoicesStore } from "./InvoicesContext";

export const useInvoices = (): InvoicesStore => useStore(InvoicesContext);

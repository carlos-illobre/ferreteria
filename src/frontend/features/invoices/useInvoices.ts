import { useContext } from "preact/hooks";
import { InvoicesContext, type InvoicesStore } from "./InvoicesContext";

export const useInvoices = (): InvoicesStore => useContext(InvoicesContext) as InvoicesStore;

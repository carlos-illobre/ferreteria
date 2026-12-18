// CU-15
// The invoices of the chosen filter, in the order they come.
import type { SupplierInvoice } from "@shared/invoices/types";
import { isInFilter } from "./invoiceFilters";
import { useInvoices } from "./useInvoices";

export const useShown = (): SupplierInvoice[] => {
  const invoices = useInvoices();
  return invoices.all.value.filter((each) => isInFilter(invoices.filter.value, invoices.stateOf(each)));
};

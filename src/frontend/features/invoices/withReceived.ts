import type { SupplierInvoice } from "@shared/invoices/types";

// The ones that came with the goods (Recepción, CU-13) join the rest; the same invoice only once.
export const withReceived = (own: SupplierInvoice[], received: SupplierInvoice[]): SupplierInvoice[] => [
  ...received,
  ...own.filter(({ id }) => !received.some((each) => each.id === id)),
];

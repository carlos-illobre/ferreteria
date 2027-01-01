// The request that reads each kind of document, as its Idempotency-Key is kept with (ADR-0034 §5).
import type { DocumentKind } from "@shared/reading/types";

export const readerRoutes: Record<DocumentKind, string> = {
  deliveryNote: "POST /api/receive/read",
  invoice: "POST /api/invoices/read",
  notebook: "POST /api/sales/readNotebook",
  receipt: "POST /api/expenses/read",
};

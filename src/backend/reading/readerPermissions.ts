// The permission of the screen that reads each kind of document (permisos.md «Descartar una foto leída sin
// confirmarla», ADR-0047 §3): only it may discard that reading.
import type { PermissionId } from "@modules/access/shared/types";
import type { DocumentKind } from "@shared/reading/types";

export const readerPermissions: Record<DocumentKind, PermissionId> = {
  deliveryNote: "receive.save",
  invoice: "invoices.manage",
  notebook: "sales.paper",
  receipt: "expenses.manage",
};

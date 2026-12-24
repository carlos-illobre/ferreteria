// The table Facturas' person changes by hand, for the audit (RF-AU-05, ADR-0050 §1.2, §2 and §8): the supplier
// invoice, named by its number, and its supplier (personal: without its name).
import type { AuditTable } from "@backend/app/auditTables";

export const auditTables: Record<string, AuditTable> = {
  supplier_invoice: {
    key: ["id"],
    names: {
      table: "Factura",
      fields: {
        id: "Factura",
        supplier_id: "Proveedor",
        number: "Número",
        total_cents: "Total",
        due_day: "Vence",
        paid_day: "Pagada",
        receiving_id: "Recepción",
        created_at: "Cargada",
        day: "Día",
      },
    },
    targetsOf: (row) => [
      { kind: "invoice", id: String(row["id"]), name: `Factura ${String(row["number"])}` },
      { kind: "supplier", id: String(row["supplier_id"]), name: null },
    ],
    notPersonal: [
      "id",
      "supplier_id",
      "number",
      "total_cents",
      "due_day",
      "paid_day",
      "receiving_id",
      "created_at",
      "day",
    ],
  },
};

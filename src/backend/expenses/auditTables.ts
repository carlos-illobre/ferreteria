// The table Costos fijos' person changes by hand, for the audit (RF-AU-05, ADR-0050 §1.2 and §2): the fixed cost,
// without its name (Actividad shows today's).
import type { AuditTable } from "@backend/app/auditTables";

export const auditTables: Record<string, AuditTable> = {
  fixed_cost: {
    key: ["id"],
    names: {
      table: "Costo fijo",
      fields: {
        id: "Costo fijo",
        category: "Categoría",
        name: "Nombre",
        amount_cents: "Monto",
        paid_day: "Pagado",
        month: "Mes",
        is_recurring: "Todos los meses",
        recurring_from_id: "Repite",
        receipt_name: "Comprobante",
        created_at: "Cargado",
      },
    },
    targetsOf: (row) => [{ kind: "fixedCost", id: String(row["id"]), name: null }],
    // Free text and a file's name, which may be of whoever is paid (S4 SRV-4).
    personal: ["name", "receipt_name"],
    notPersonal: [
      "id",
      "category",
      "amount_cents",
      "paid_day",
      "month",
      "is_recurring",
      "recurring_from_id",
      "created_at",
    ],
  },
};

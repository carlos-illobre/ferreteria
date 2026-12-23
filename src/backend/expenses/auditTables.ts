// The table Costos fijos' person changes by hand, for the audit (RF-AU-05, ADR-0050 §1.2 and §2): the fixed cost,
// named as it was saved («Luz»).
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
    targetsOf: (row) => [{ kind: "fixedCost", id: String(row["id"]), name: String(row["name"]) }],
  },
};

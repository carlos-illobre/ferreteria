// Costos fijos' types of action for the audit (RF-AU-05, ADR-0050 §1.1): saving a cost and confirming a recurring one.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

const group = "Costos fijos";

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "expenses.added",
    text: () => "Cargó un costo fijo",
    ...{ group, icon: "receipt", tone: "plain" },
  },
  {
    id: "expenses.confirmed",
    text: () => "Confirmó el pago de un costo fijo",
    ...{ group, icon: "clipboard-check", tone: "plain" },
  },
];

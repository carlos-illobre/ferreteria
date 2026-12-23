// Costos fijos' types of action for the audit (RF-AU-05, ADR-0050 §1.1): saving a cost and confirming a recurring one.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import { phraseWithTarget } from "@shared/sell/phraseWithTarget";

const group = "Costos fijos";

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "expenses.added",
    text: (entry) =>
      phraseWithTarget(entry, "fixedCost", {
        named: (cost) => `Cargó el costo fijo ${cost}`,
        unnamed: "Cargó un costo fijo",
      }),
    ...{ group, icon: "receipt", tone: "plain" },
  },
  {
    id: "expenses.confirmed",
    text: (entry) =>
      phraseWithTarget(entry, "fixedCost", {
        named: (cost) => `Confirmó el pago del costo fijo ${cost}`,
        unnamed: "Confirmó el pago de un costo fijo",
      }),
    ...{ group, icon: "clipboard-check", tone: "plain" },
  },
];

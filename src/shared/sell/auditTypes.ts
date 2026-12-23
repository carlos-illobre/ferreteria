// Vender's types of action for the audit (RF-AU-05, ADR-0050 §1.1): the charge of a sale.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import { phraseWithTarget } from "./phraseWithTarget";

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "sell.charged",
    text: (entry) =>
      phraseWithTarget(entry, "sale", { named: (sale) => `Cobró la ${sale}`, unnamed: "Cobró una venta" }),
    group: "Vender",
    icon: "shopping-cart",
    tone: "plain",
  },
];

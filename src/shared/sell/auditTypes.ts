// Vender's types of action for the audit (RF-AU-05, ADR-0050 §1.1): the charge of a sale, with or without internet.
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
  // RF-SC-19: made without internet; the entry says when it was made and when it arrived.
  {
    id: "sell.chargedOffline",
    text: (entry) =>
      phraseWithTarget(entry, "sale", {
        named: (sale) => `Cobró sin internet la ${sale}`,
        unnamed: "Cobró una venta sin internet",
      }),
    group: "Vender",
    icon: "wifi-off",
    tone: "plain",
  },
];

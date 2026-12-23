// Facturas' types of action for the audit (RF-AU-05, ADR-0050 §1.1): saving a supplier invoice and marking it paid.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import { phraseWithTarget } from "@shared/sell/phraseWithTarget";

const group = "Facturas";

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "invoices.added",
    text: (entry) =>
      phraseWithTarget(entry, "invoice", {
        named: (invoice) => `Cargó la ${invoice}`,
        unnamed: "Cargó una factura",
      }),
    ...{ group, icon: "file-text", tone: "plain" },
  },
  {
    id: "invoices.paid",
    text: (entry) =>
      phraseWithTarget(entry, "invoice", {
        named: (invoice) => `Marcó como pagada la ${invoice}`,
        unnamed: "Marcó como pagada una factura",
      }),
    ...{ group, icon: "banknote", tone: "plain" },
  },
];

// Ventas del día y caja's types of action for the audit (RF-AU-05, ADR-0050 §1.1): void and return a sale (red),
// the sales noted on paper, and opening, closing and reopening the cash register.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";
import { phraseWithTarget } from "@shared/sell/phraseWithTarget";

const group = "Ventas del día y caja";

const onCash = (verb: string) => (entry: Parameters<AuditTypeDeclaration["text"]>[0]) =>
  phraseWithTarget(entry, "cashRegister", {
    named: (cash) => `${verb} la ${cash}`,
    unnamed: `${verb} la caja`,
  });

const paperText: AuditTypeDeclaration["text"] = ({ counts }) => {
  const sales = counts["sales"];
  if (sales === undefined) return "Cargó ventas en papel";
  return sales === 1 ? "Cargó 1 venta en papel" : `Cargó ${sales} ventas en papel`;
};

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "sales.voided",
    text: (entry) =>
      phraseWithTarget(entry, "sale", { named: (sale) => `Anuló la ${sale}`, unnamed: "Anuló una venta" }),
    ...{ group, icon: "ban", tone: "destructive" },
  },
  {
    id: "sales.returned",
    text: (entry) =>
      phraseWithTarget(entry, "sale", {
        named: (sale) => `Devolvió productos de la ${sale}`,
        unnamed: "Devolvió productos de una venta",
      }),
    ...{ group, icon: "hand-coins", tone: "destructive" },
  },
  { id: "sales.paperSaved", text: paperText, group, icon: "notebook-pen", tone: "plain" },
  { id: "sales.cashOpened", text: onCash("Abrió"), group, icon: "lock-open", tone: "plain" },
  {
    id: "sales.cashChangeCorrected",
    text: onCash("Corrigió el cambio de"),
    ...{ group, icon: "piggy-bank", tone: "plain" },
  },
  { id: "sales.cashClosed", text: onCash("Cerró"), group, icon: "lock", tone: "plain" },
  { id: "sales.cashReopened", text: onCash("Volvió a abrir"), group, icon: "history", tone: "plain" },
];

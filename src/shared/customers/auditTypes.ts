// Clientes' types of action for the audit (RF-AU-05, RF-AU-14, ADR-0050 §1.1 and §8): a customer's name is personal,
// so no phrase says it; the screen shows the customer's name of today.
import type { AuditTypeDeclaration } from "@modules/audit/shared/types";

const group = "Clientes";

export const auditTypes: AuditTypeDeclaration[] = [
  { id: "customers.added", text: () => "Agregó un cliente", group, icon: "user", tone: "plain" },
  {
    id: "customers.removed",
    text: () => "Borró un cliente recién agregado",
    ...{ group, icon: "user-minus", tone: "destructive" },
  },
  {
    id: "customers.changed",
    text: () => "Cambió los datos de un cliente",
    group,
    icon: "pen-line",
    tone: "plain",
  },
  {
    id: "customers.blocked",
    text: () => "Bloqueó la cuenta corriente de un cliente",
    ...{ group, icon: "circle-slash", tone: "plain" },
  },
  {
    id: "customers.unblocked",
    text: () => "Desbloqueó la cuenta corriente de un cliente",
    ...{ group, icon: "badge-check", tone: "plain" },
  },
  {
    id: "customers.charged",
    text: () => "Cobró un pago de la cuenta corriente de un cliente",
    ...{ group, icon: "wallet", tone: "plain" },
  },
];

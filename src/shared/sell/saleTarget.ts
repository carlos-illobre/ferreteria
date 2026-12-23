// The sale as the audit names it (ADR-0050 §1.2): by what was charged, «Venta de $ 1.500», the same in the charge,
// the void and a return of it.
import type { AuditTarget } from "@modules/audit/shared/types";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";

export const saleTarget = (id: string, totalCents: number): AuditTarget => ({
  kind: "sale",
  id,
  name: `Venta de ${formatMoney(totalCents / 100)}`,
});

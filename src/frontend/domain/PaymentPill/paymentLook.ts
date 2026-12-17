import type { IconName } from "@lib/ui/index";
import type { PaymentMethodId } from "@shared/sell/types";

export interface PaymentLook {
  // How every screen names it (Vender's list, Ventas, Cliente, Reportes, Administración).
  name: string;
  icon: IconName;
  // The fixed color of each kind of payment (tokens --pay-*).
  tone: "cash" | "transfer" | "card" | "account";
  note?: string;
}

// How each payment method is named and drawn, the same everywhere (docs/ux/lineamientos.md, colors with
// meaning). The names replace features/sales/methodNames.ts and methodNames of features/customers/
// accountText.ts; the mocks (sell/mocks/paymentMethods.ts, reports/mocks/periodReports.ts, shared/admin/
// paramGroups.ts) say the same. The short «A cuenta» of Ventas' filters and stats is another text on purpose.
export const paymentLook: Record<PaymentMethodId, PaymentLook> = {
  cash: { name: "Efectivo", icon: "banknote", tone: "cash" },
  mp: { name: "Mercado Pago", icon: "smartphone", tone: "transfer" },
  transfer: { name: "Transferencia", icon: "landmark", tone: "transfer" },
  debit: { name: "Débito", icon: "credit-card", tone: "card" },
  credit: { name: "Crédito", icon: "credit-card", tone: "card" },
  account: { name: "Cuenta corriente", icon: "notebook-pen", tone: "account", note: "A nombre del cliente" },
};

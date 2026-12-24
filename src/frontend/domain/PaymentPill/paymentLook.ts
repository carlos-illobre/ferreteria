// How each payment method is named (shared/sell/paymentMethodNames, as the backend says it) and drawn, the same
// everywhere (docs/ux/lineamientos.md, colors with meaning); the mocks (sell/mocks/paymentMethods.ts,
// reports/mocks/periodReports.ts, shared/admin/paramGroups.ts) say the same. The short «A cuenta» of Ventas' filters and stats is another text
// on purpose.
import type { IconName } from "@modules/ui-kit/client/ui/index";
import { paymentMethodNames } from "@shared/sell/paymentMethodNames";
import type { PaymentMethodId } from "@shared/sell/types";

export interface PaymentLook {
  // How every screen names it (Vender's list, Ventas, Cliente, Reportes, Administración).
  name: string;
  icon: IconName;
  // The fixed color of each kind of payment (tokens --pay-*).
  tone: "cash" | "transfer" | "card" | "account";
  note?: string;
}

export const paymentLook: Record<PaymentMethodId, PaymentLook> = {
  cash: { name: paymentMethodNames.cash, icon: "banknote", tone: "cash" },
  mp: { name: paymentMethodNames.mp, icon: "smartphone", tone: "transfer" },
  transfer: { name: paymentMethodNames.transfer, icon: "landmark", tone: "transfer" },
  debit: { name: paymentMethodNames.debit, icon: "credit-card", tone: "card" },
  credit: { name: paymentMethodNames.credit, icon: "credit-card", tone: "card" },
  account: {
    name: paymentMethodNames.account,
    icon: "notebook-pen",
    tone: "account",
    note: "A nombre del cliente",
  },
};

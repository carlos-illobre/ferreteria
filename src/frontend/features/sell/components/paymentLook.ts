import type { IconName } from "@lib/ui/index";
import type { PaymentMethodId } from "@shared/sell/types";

export interface PaymentLook {
  icon: IconName;
  // The fixed color of each kind of payment (tokens --pay-*).
  tone: "cash" | "transfer" | "card" | "account";
  note?: string;
}

// How each payment method is drawn, the same everywhere (docs/ux/lineamientos.md, colors with meaning).
export const paymentLook: Record<PaymentMethodId, PaymentLook> = {
  cash: { icon: "banknote", tone: "cash" },
  mp: { icon: "smartphone", tone: "transfer" },
  transfer: { icon: "landmark", tone: "transfer" },
  debit: { icon: "credit-card", tone: "card" },
  credit: { icon: "credit-card", tone: "card" },
  account: { icon: "notebook-pen", tone: "account", note: "A nombre del cliente" },
};

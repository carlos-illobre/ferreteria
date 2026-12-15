import type { PaymentMethodId } from "@shared/sell/types";

// How the screen names each payment method (the same names as Vender's list).
export const methodNames: Record<PaymentMethodId, string> = {
  cash: "Efectivo",
  mp: "Mercado Pago",
  transfer: "Transferencia",
  debit: "Débito",
  credit: "Crédito",
  account: "Cuenta corriente",
};

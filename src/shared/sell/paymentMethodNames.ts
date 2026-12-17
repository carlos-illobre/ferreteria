// RF-VE-04: how every screen names each payment method (Vender, Ventas, Cliente, Reportes, Administración).
import type { PaymentMethodId } from "./types";

export const paymentMethodNames: Record<PaymentMethodId, string> = {
  cash: "Efectivo",
  mp: "Mercado Pago",
  transfer: "Transferencia",
  debit: "Débito",
  credit: "Crédito",
  account: "Cuenta corriente",
};

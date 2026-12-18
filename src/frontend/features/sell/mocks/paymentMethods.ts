// CU-09
// RF-VE-04, RF-PR-11: the six methods with the surcharges of Administración.
import type { PaymentMethod } from "@shared/sell/types";

export const paymentMethods: PaymentMethod[] = [
  { id: "cash", name: "Efectivo", surcharge: 0 },
  { id: "mp", name: "Mercado Pago", surcharge: 0 },
  { id: "transfer", name: "Transferencia", surcharge: 0 },
  { id: "debit", name: "Débito", surcharge: 0 },
  { id: "credit", name: "Crédito", surcharge: 10 },
  { id: "account", name: "Cuenta corriente", surcharge: 0 },
];

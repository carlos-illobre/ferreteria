import type { PaymentMethodId } from "@shared/sell/types";

// Where a difference of the count was («faltaron $ 2.000 en efectivo»).
export const methodPlace: Record<PaymentMethodId, string> = {
  cash: "en efectivo",
  mp: "en Mercado Pago",
  transfer: "en transferencias",
  debit: "en débito",
  credit: "en crédito",
  account: "en cuenta corriente",
};

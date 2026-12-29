// CU-10 RF-VE-08
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { givenBack } from "@shared/sales/givenBack";
import { givenBackText } from "@shared/sales/givenBackText";
import type { AccountPaid, DaySale, PaidPart } from "@shared/sales/types";
import { getAccountPaid } from "./api";

export interface MoneyBack {
  // What was paid of a purchase on account has not arrived yet.
  isLoading: boolean;
  parts: PaidPart[];
  // null: there is nothing to say.
  text: string | null;
}

const textOf = (paid: AccountPaid, parts: PaidPart[]): string | null => {
  if (!paid.payments.length) return null;
  return parts.length
    ? `Hay que devolverle ${givenBackText(parts)}, de lo que ya pagó de esta compra.`
    : "No hay que devolverle plata: lo que ya pagó cuenta para lo que se queda.";
};

// How much to give back and by which means, before confirming: of a purchase on account, what was paid above what
// the customer keeps. `back` is how much of each product comes back; null: voided, nothing is kept.
export const useMoneyBack = (sale: DaySale, back: number[] | null): MoneyBack => {
  const isOnAccount = sale.paymentMethod === "account";
  const paid = useLoaded(async () => (isOnAccount ? getAccountPaid(sale.id) : null), [sale.id], {
    isBeforePaint: true,
  });
  if (!paid || back?.every((quantity) => quantity === 0))
    return { isLoading: isOnAccount && !paid, parts: [], text: null };
  const kept = sale.items.map(({ lineId, quantity }, index) => ({
    lineId,
    quantity: back ? quantity - (back[index] as number) : 0,
  }));
  const parts = givenBack(paid, kept);
  return { isLoading: false, parts, text: textOf(paid, parts) };
};

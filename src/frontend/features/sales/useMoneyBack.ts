// CU-10 RF-VE-08
import { useState } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { givenBack } from "@shared/sales/givenBack";
import { givenBackText } from "@shared/sales/givenBackText";
import { isSameMoney } from "@shared/sales/isSameMoney";
import type { AccountPaid, DaySale, PaidPart } from "@shared/sales/types";
import { getAccountPaid } from "./api";

export interface MoneyBack {
  // What was paid of a purchase on account has not arrived yet.
  isLoading: boolean;
  parts: PaidPart[];
  // null: there is nothing to say.
  text: string | null;
  // Asks again, before confirming: whether it is still what the window says. If not, the window says the new one.
  isStill: () => Promise<boolean>;
}

const textOf = (paid: AccountPaid, parts: PaidPart[]): string | null => {
  if (!paid.payments.length) return null;
  return parts.length
    ? `Hay que devolverle ${givenBackText(parts)}, de lo que ya pagó de esta compra.`
    : "No hay que devolverle plata: lo que ya pagó cuenta para lo que se queda.";
};

const saidText = (text: string | null, isChanged: boolean): string | null =>
  isChanged ? `Cambió lo que hay que devolver. ${text ?? "Ahora no hay que devolverle plata."}` : text;

// `back` is how much of each product comes back; null: voided, nothing is kept.
const partsOf = (paid: AccountPaid, sale: DaySale, back: number[] | null): PaidPart[] =>
  givenBack(
    paid,
    sale.items.map(({ lineId, quantity }, index) => ({
      lineId,
      quantity: back ? quantity - (back[index] as number) : 0,
    })),
  );

const nothing = { parts: [], text: null, isStill: async () => true };

const isNone = (back: number[] | null): boolean => Boolean(back?.every((quantity) => quantity === 0));

// What was paid, asked as the window opens; undefined until it arrives, null when nothing is on account.
const usePaid = (sale: DaySale): [AccountPaid | null | undefined, (paid: AccountPaid) => void, boolean] => {
  const load = async (): Promise<AccountPaid | null> =>
    sale.paymentMethod === "account" ? getAccountPaid(sale.id) : null;
  const first = useLoaded(load, [sale.id], { isBeforePaint: true });
  const [newer, setNewer] = useState<AccountPaid | null>(null);
  return [newer ?? first, setNewer, newer !== null];
};

// How much to give back and by which means, before confirming: of a purchase on account, what was paid above what
// the customer keeps. isRefused: the server refused what it said before.
export const useMoneyBack = (sale: DaySale, back: number[] | null, isRefused: boolean): MoneyBack => {
  const [paid, setPaid, isNewer] = usePaid(sale);
  if (!paid || isNone(back)) return { ...nothing, isLoading: sale.paymentMethod === "account" && !paid };
  const parts = partsOf(paid, sale, back);
  const text = textOf(paid, parts);
  const isStill = async (): Promise<boolean> => {
    // Without an answer it goes on: the server checks it again.
    const now = await getAccountPaid(sale.id).catch(() => paid);
    const isSame = isSameMoney(parts, partsOf(now, sale, back));
    if (!isSame) setPaid(now);
    return isSame;
  };
  return { isLoading: false, parts, text: saidText(text, isNewer || isRefused), isStill };
};

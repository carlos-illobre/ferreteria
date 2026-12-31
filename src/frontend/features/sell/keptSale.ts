// RF-GE-04, ADR-0041 §3: the sale in progress is kept on the device while it changes (sessionStorage: this tab
// only), so «Actualizar» to a new version, or any reload, opens Vender with it. It is the person's: only they get it
// back (personValue, S6 UI-2).
import { effect } from "@preact/signals";
import { personValue } from "@domain/KeptForPerson/personValue";
import type { Customer, InvoiceType, PaymentMethodId, SaleLine } from "@shared/sell/types";
import type { Sell } from "./createSell";

export interface KeptSale {
  lines: SaleLine[];
  invoice: InvoiceType;
  customer: Customer | null;
  paymentId: PaymentMethodId;
}

const KEY = "ferrebress-sale";

// null: nothing was kept in this tab for whoever is in.
export const keptSale = (): KeptSale | null => {
  const kept = personValue.read(KEY);
  return kept === null ? null : (JSON.parse(kept) as KeptSale);
};

// Writes it on every change until the returned function stops it: the screen closes, and what comes later is of no sale on it
// (saleRef): the one that opens again is read from here.
export const keepSale = (sell: Sell): (() => void) => {
  const stop = effect(() => {
    const kept: KeptSale = {
      lines: sell.lines.value,
      invoice: sell.invoice.value,
      customer: sell.customer.value,
      paymentId: sell.paymentId.value,
    };
    personValue.write(KEY, JSON.stringify(kept));
  });
  return () => {
    stop();
    sell.saleRef.value = Symbol("closed");
  };
};

// RNF-29 «Salir»: the sale, with its customer and their debt, does not open for whoever signs in next in this tab.
export const forgetKeptSale = (): void => personValue.write(KEY, null);

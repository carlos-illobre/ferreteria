// RF-GE-04, ADR-0041 §3: the sale in progress is kept on the device while it changes (sessionStorage: this tab
// only), so «Actualizar» to a new version, or any reload, opens Vender with it.
import { effect } from "@preact/signals";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import type { Customer, InvoiceType, PaymentMethodId, SaleLine } from "@shared/sell/types";
import type { Sell } from "./createSell";

export interface KeptSale {
  lines: SaleLine[];
  invoice: InvoiceType;
  customer: Customer | null;
  paymentId: PaymentMethodId;
}

const KEY = "ferrebress-sale";

// null: nothing was kept in this tab.
export const keptSale = (): KeptSale | null => {
  const kept = sessionValue.read(KEY);
  return kept === null ? null : (JSON.parse(kept) as KeptSale);
};

// Writes it on every change until the returned function stops it (the screen closes).
export const keepSale = (sell: Sell): (() => void) =>
  effect(() => {
    const kept: KeptSale = {
      lines: sell.lines.value,
      invoice: sell.invoice.value,
      customer: sell.customer.value,
      paymentId: sell.paymentId.value,
    };
    sessionValue.write(KEY, JSON.stringify(kept));
  });

// RNF-29 «Salir»: the sale, with its customer and their debt, does not open for whoever signs in next in this tab.
export const forgetKeptSale = (): void => sessionValue.write(KEY, null);

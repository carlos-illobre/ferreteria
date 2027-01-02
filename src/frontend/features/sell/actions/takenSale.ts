// CU-09 step 5: the sale as it is on the screen, taken in one go at the tap: what is charged, for how much, and how it is told.
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import type { ChargeLine, SaleLine, ChargeSale } from "@shared/sell/types";
import type { Sell } from "../createSell";

// What the person hears of it if it is not saved.
export interface FailedCharge {
  money: string;
  text: string;
  kind: string;
}

export interface TakenSale {
  sale: ChargeSale;
  surcharge: number;
  total: number;
  failed: FailedCharge;
}

// In the unit shown (RF-VE-18). How much it brings is only for this device, while the sale waits on it (soldHere): the server knows it by itself.
const lineSent = (store: Sell, line: SaleLine): ChargeLine => ({
  ...line,
  unit: store.productOf(line).unit,
  unitPrice: store.unitPrice(line) as number,
});

export const takeSale = (store: Sell): TakenSale => {
  const { value: total } = store.total;
  const money = formatMoney(total);
  return {
    sale: {
      lines: store.lines.value.map((line) => lineSent(store, line)),
      paymentMethod: store.paymentId.value,
      invoiceType: store.invoice.value,
      customerId: store.customer.value?.id ?? null,
    },
    ...{ surcharge: store.payment.value.surcharge, total },
    failed: { money, text: `No se pudo guardar el cobro de ${money}`, kind: "sale" },
  };
};

// What changed since the tap would leave the screen without being charged: the sale stays there, to be charged again.
export const isStillIt = (store: Sell, taken: TakenSale): boolean =>
  JSON.stringify(takeSale(store)) === JSON.stringify(taken);

export const sayItChanged = (): void =>
  void showToast({
    text: "La venta cambió mientras se cobraba: tocá «Cobrar» otra vez",
    icon: "circle-alert",
  });

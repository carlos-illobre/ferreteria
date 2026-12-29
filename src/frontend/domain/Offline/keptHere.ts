// RF-SC-12, RF-SC-24, RF-SC-25, RF-SC-36 (CU-25): what waits on this device, as the band, the list and «Salir» say it. Asked again each time
// something is kept, undone or sent.
import { signal } from "@preact/signals";
import type { Operation } from "@modules/offline-queue/shared/types";
import type { PaymentMethodId } from "@shared/sell/types";
import { offlineKit } from "./offlineKit";
import type { OfflineSale } from "./offlineSales";

export interface KeptSale {
  id: string;
  // When it was made.
  at: string;
  products: number;
  paymentMethod: PaymentMethodId;
  total: number;
}

export interface KeptHere {
  // This sign-in's, the last one first.
  sales: KeptSale[];
  // Of other sign-ins: another day's, or another person's.
  others: number;
  unreadable: IDBValidKey[];
  // Of an account that was taken away; only whoever may take them out hears it (RF-SC-25).
  closedAccount: IDBValidKey[];
  // The server failed with them too many times.
  leftBehind: number;
}

const nothing: KeptHere = { sales: [], others: 0, unreadable: [], closedAccount: [], leftBehind: 0 };

const saleOf = ({ id, doneAt, data }: Operation): KeptSale => {
  const { lines, paymentMethod, total } = data as OfflineSale;
  return { id, at: doneAt.time, products: lines.length, paymentMethod, total };
};

const now = signal(nothing);

export const keptHere = {
  now,
  // Whoever was in left: nothing of theirs stays in sight.
  forget: (): void => void (now.value = nothing),
  // It never fails: without the device's database nothing was kept.
  refresh: async (): Promise<KeptHere> => {
    const waiting = await offlineKit()
      .then(({ queue }) => queue.waiting())
      .catch(() => null);
    now.value = waiting ? { ...waiting, sales: waiting.mine.map(saleOf).reverse() } : nothing;
    return now.peek();
  },
};

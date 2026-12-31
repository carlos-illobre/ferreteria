// CU-09
// The sale in progress: its signals and what is computed from them. It opens with the one kept on the device,
// if any (RF-GE-04).
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { chargeTotal, type ChargeTotal } from "@shared/sell/chargeTotal";
import type {
  Customer,
  InvoiceType,
  PaymentMethod,
  PaymentMethodId,
  Product,
  SaleLine,
} from "@shared/sell/types";
import { sumBy } from "@shared/arrays/sumBy";
import type { SellData } from "./sellData";
import { createLineMath, type LineMath } from "./createLineMath";
import type { KeptSale } from "./keptSale";

// Who the customer dialog is choosing for: any sale, or one on account (only those who can).
export type CustomerPick = "sale" | "account";

export interface Sell extends LineMath {
  data: SellData;
  // The device's catalog (ADR-0029): a new photo or barcode shows at once, and so do the server's new prices.
  products: Signal<Product[]>;
  // Which sale it is: another one once it is charged or a new one starts, the same while it changes; «Deshacer» brings its own back.
  saleRef: Signal<symbol>;
  lines: Signal<SaleLine[]>;
  selectedId: Signal<string | null>;
  // The last product added, also when it was there and there is one more of it.
  latestId: Signal<string | null>;
  invoice: Signal<InvoiceType>;
  customer: Signal<Customer | null>;
  paymentId: Signal<PaymentMethodId>;
  // «Cómo sale el total» stays as the seller left it during the sale.
  isWhyOpen: Signal<boolean>;
  isCharged: Signal<boolean>;
  isCharging: Signal<boolean>;
  // The window that asks before charging is open (RF-VE-15).
  isAsking: Signal<boolean>;
  // It opened by itself: what was confirmed was not charged, and there is something new to read.
  isAskingAgain: Signal<boolean>;
  // RF-PR-13: what the device showed before the server's new prices (by product id), until «Cobrar» again.
  oldPrices: Signal<Record<string, number>>;
  oldTotal: Signal<number | null>;
  // Up each time the person asks which price is missing (RF-TE-42).
  priceAsks: Signal<number>;
  // The open layers that more than one place opens.
  manualLineId: Signal<string | null>;
  customerPick: Signal<CustomerPick | null>;
  isScanning: Signal<boolean>;
  // The product whose data, barcode or photo is open (T3: CU-06, RF-VE-10).
  detailId: Signal<string | null>;
  barcodeId: Signal<string | null>;
  photoId: Signal<string | null>;
  subtotal: ReadonlySignal<number>;
  payment: ReadonlySignal<PaymentMethod>;
  // The selected line, or the first one when it was removed.
  selected: ReadonlySignal<SaleLine | undefined>;
  pendingCount: ReadonlySignal<number>;
  total: ReadonlySignal<number>;
  totalWith: (method: PaymentMethod) => ChargeTotal;
}

const layers = (): Pick<
  Sell,
  "manualLineId" | "customerPick" | "isScanning" | "detailId" | "barcodeId" | "photoId"
> => ({
  manualLineId: signal<string | null>(null),
  customerPick: signal<CustomerPick | null>(null),
  isScanning: signal(false),
  detailId: signal<string | null>(null),
  barcodeId: signal<string | null>(null),
  photoId: signal<string | null>(null),
});

const chargeState = (
  data: SellData,
): Pick<
  Sell,
  "saleRef" | "isCharged" | "isCharging" | "isAsking" | "isAskingAgain" | "oldPrices" | "oldTotal"
> => ({
  saleRef: signal(Symbol("sale")),
  isCharged: signal(data.sale.isCharged),
  isCharging: signal(false),
  isAsking: signal(false),
  isAskingAgain: signal(false),
  oldPrices: signal<Record<string, number>>({}),
  oldTotal: signal<number | null>(null),
});

const newSale = (data: SellData): KeptSale => ({
  lines: data.sale.lines,
  invoice: "B",
  customer: null,
  paymentId: "cash",
});

export const createSell = (
  data: SellData,
  products: Signal<Product[]>,
  kept: KeptSale | null = null,
): Sell => {
  const math = createLineMath({ products, settings: data.settings, manualPrices: data.manualPrices });
  const sale = kept ?? newSale(data);
  const lines = signal(sale.lines);
  const selectedId = signal(sale.lines[0]?.productId ?? null);
  const paymentId = signal<PaymentMethodId>(sale.paymentId);
  const subtotal = computed(() => sumBy(lines.value, (line) => (math.unitPrice(line) ?? 0) * line.quantity));
  const totalWith = (method: PaymentMethod): ChargeTotal =>
    chargeTotal(subtotal.value, method.surcharge, data.settings.roundMultiple);
  const payment = computed(
    () => data.paymentMethods.find(({ id }) => id === paymentId.value) as PaymentMethod,
  );
  return {
    ...math,
    data,
    products,
    lines,
    selectedId,
    latestId: signal<string | null>(null),
    invoice: signal<InvoiceType>(sale.invoice),
    customer: signal<Customer | null>(sale.customer),
    paymentId,
    isWhyOpen: signal(true),
    priceAsks: signal(0),
    ...chargeState(data),
    ...layers(),
    subtotal,
    payment,
    selected: computed(
      () => lines.value.find((line) => line.productId === selectedId.value) ?? lines.value[0],
    ),
    pendingCount: computed(() => lines.value.filter((line) => math.unitPrice(line) === null).length),
    total: computed(() => totalWith(payment.value).total),
    totalWith,
  };
};

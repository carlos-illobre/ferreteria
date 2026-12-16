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
import type { SellData } from "./api";
import { createLineMath, type LineMath } from "./createLineMath";

// Who the customer dialog is choosing for: any sale, or one on account (only those who can).
export type CustomerPick = "sale" | "account";

export interface Sell extends LineMath {
  data: SellData;
  // The products, as their photo and barcode get updated during the sale.
  products: Signal<Product[]>;
  lines: Signal<SaleLine[]>;
  selectedId: Signal<string | null>;
  invoice: Signal<InvoiceType>;
  customer: Signal<Customer | null>;
  paymentId: Signal<PaymentMethodId>;
  // «Cómo sale el total» stays as the seller left it during the sale.
  isWhyOpen: Signal<boolean>;
  isCharged: Signal<boolean>;
  isCharging: Signal<boolean>;
  // RF-PR-13: what the device showed before the server's new prices (by product id), until «Cobrar» again.
  oldPrices: Signal<Record<string, number>>;
  oldTotal: Signal<number | null>;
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

// The sale in progress: its signals and what is computed from them.
export const createSell = (data: SellData): Sell => {
  const products = signal(data.products);
  const math = createLineMath(products, data.settings);
  const lines = signal(data.sale.lines);
  const selectedId = signal(data.sale.lines[0]?.productId ?? null);
  const paymentId = signal<PaymentMethodId>("cash");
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
    invoice: signal<InvoiceType>("B"),
    customer: signal<Customer | null>(null),
    paymentId,
    isWhyOpen: signal(true),
    isCharged: signal(data.sale.isCharged),
    isCharging: signal(false),
    oldPrices: signal<Record<string, number>>({}),
    oldTotal: signal<number | null>(null),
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

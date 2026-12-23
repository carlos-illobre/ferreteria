// CU-11 RF-IN-04 RF-VE-07: the signals of Inventario.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { parseDecimal } from "@modules/es-ar/shared/parseDecimal";
import type { StockPlace } from "@shared/catalog/types";
import type { CountedToday } from "@shared/count/types";
import { saleStepOf } from "@shared/sell/saleStepOf";
import type { Product } from "@shared/sell/types";
import type { CountData } from "./countData";

export interface Count {
  data: CountData;
  // The device's catalog (ADR-0029): a count shows at once, and the next sync brings the server's row.
  products: Signal<Product[]>;
  places: Signal<Record<string, StockPlace>>;
  today: Signal<CountedToday[]>;
  // The product being counted; null: nothing scanned yet.
  productId: Signal<string | null>;
  // What was typed, as typed («84,5»).
  typed: Signal<string>;
  isScanning: Signal<boolean>;
  isPlacing: Signal<boolean>;
  isWritingOff: Signal<boolean>;
  // The phone's «Buscar el producto».
  isPicking: Signal<boolean>;
  photoId: Signal<string | null>;
  product: ReadonlySignal<Product | null>;
  quantity: ReadonlySignal<number | null>;
  // What is sold by fractions is counted with decimals (RF-VE-07): its step; null, whole units.
  step: ReadonlySignal<number | null>;
}

// RF-VE-07: the product's own step, else its unit's; null: whole units.
const stepOf = (product: Product | null, data: CountData): number | null =>
  product && saleStepOf(product, data.unitSteps);

export const createCount = (data: CountData, products: Signal<Product[]>): Count => {
  const productId = signal(data.productId);
  const typed = signal(data.typed);
  const product = computed(() => products.value.find(({ id }) => id === productId.value) ?? null);
  return {
    data,
    products,
    places: signal(data.places),
    today: signal(data.today),
    productId,
    typed,
    isScanning: signal(false),
    isPlacing: signal(false),
    isWritingOff: signal(false),
    isPicking: signal(false),
    photoId: signal(null),
    product,
    quantity: computed(() => parseDecimal(typed.value)),
    step: computed(() => stepOf(product.value, data)),
  };
};

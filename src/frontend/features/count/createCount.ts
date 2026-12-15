import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import type { StockPlace } from "@shared/catalog/types";
import type { CountedToday } from "@shared/count/types";
import type { Product } from "@shared/sell/types";
import type { CountData } from "./api";

export interface CountStore {
  data: CountData;
  products: Signal<Product[]>;
  places: Signal<Record<string, StockPlace>>;
  today: Signal<CountedToday[]>;
  // The product being counted; null: nothing scanned yet.
  productId: Signal<string | null>;
  // What was typed, as typed («84,5»).
  typed: Signal<string>;
  isSaving: Signal<boolean>;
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

const quantityOf = (typed: string): number | null =>
  typed === "" ? null : Number.parseFloat(typed.replace(",", "."));

const stepOf = (product: Product | null, data: CountData): number | null =>
  product?.unit ? data.unitSteps[product.unit] : null;

export const createCount = (data: CountData): CountStore => {
  const products = signal(data.products);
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
    isSaving: signal(false),
    isScanning: signal(false),
    isPlacing: signal(false),
    isWritingOff: signal(false),
    isPicking: signal(false),
    photoId: signal(null),
    product,
    quantity: computed(() => quantityOf(typed.value)),
    step: computed(() => stepOf(product.value, data)),
  };
};

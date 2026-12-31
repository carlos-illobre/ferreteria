// CU-11 RF-IN-04 RF-VE-07: the signals of Inventario.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { parseDecimal } from "@modules/es-ar/shared/parseDecimal";
import type { StockPlace } from "@shared/catalog/types";
import type { CountedToday, CountFacts } from "@shared/count/types";
import { saleStepOf } from "@shared/sell/saleStepOf";
import type { Product } from "@shared/sell/types";
import type { CountBefore } from "./countBefore";
import type { CountData } from "./countData";
import type { SavedCount } from "./savedText";

// A count the server does not have yet (sendCount): how the product was before it, what takes it away unsent, and what
// takes away its toast alone.
export interface UnsentCount {
  before: CountBefore;
  drop: () => void;
  hideToast: () => void;
}

export interface Count {
  data: CountData;
  // The device's catalog (ADR-0029): a count shows at once, and the next sync brings the server's row.
  products: Signal<Product[]>;
  places: Signal<Record<string, StockPlace>>;
  facts: Signal<Record<string, CountFacts>>;
  today: Signal<CountedToday[]>;
  // The product being counted; null: nothing scanned yet.
  productId: Signal<string | null>;
  // What was typed, as typed («84,5»).
  typed: Signal<string>;
  // The last count saved of the product on screen; null: none since it was opened.
  saved: Signal<SavedCount | null>;
  // The number on the pad is that count: nothing new was typed.
  isPadSaved: Signal<boolean>;
  // By product.
  unsent: Signal<Record<string, UnsentCount>>;
  // The one of the product on screen.
  unsentHere: ReadonlySignal<UnsentCount | undefined>;
  isScanning: Signal<boolean>;
  isPlacing: Signal<boolean>;
  isWritingOff: Signal<boolean>;
  // The phone's «Buscar el producto».
  isPicking: Signal<boolean>;
  photoId: Signal<string | null>;
  product: ReadonlySignal<Product | null>;
  // The product as the server has it, which its count is compared with (RF-IN-05).
  compared: ReadonlySignal<Product | null>;
  quantity: ReadonlySignal<number | null>;
  // What is sold by fractions is counted with decimals (RF-VE-07): its step; null, whole units.
  step: ReadonlySignal<number | null>;
}

// RF-VE-07: the product's own step, else its unit's; null: whole units.
const stepOf = (product: Product | null, data: CountData): number | null =>
  product && saleStepOf(product, data.unitSteps);

type Windows = Pick<Count, "isScanning" | "isPlacing" | "isWritingOff" | "isPicking" | "photoId">;

const createWindows = (): Windows => ({
  isScanning: signal(false),
  isPlacing: signal(false),
  isWritingOff: signal(false),
  isPicking: signal(false),
  photoId: signal(null),
});

export const createCount = (data: CountData, products: Signal<Product[]>): Count => {
  const productId = signal(data.productId);
  const typed = signal(data.typed);
  const unsent = signal<Record<string, UnsentCount>>({});
  const unsentHere = computed(() => unsent.value[productId.value ?? ""]);
  const product = computed(() => products.value.find(({ id }) => id === productId.value) ?? null);
  return {
    data,
    products,
    places: signal(data.places),
    facts: signal(data.facts),
    today: signal(data.today),
    productId,
    typed,
    saved: signal(null),
    isPadSaved: signal(false),
    unsent,
    unsentHere,
    ...createWindows(),
    product,
    compared: computed(() => unsentHere.value?.before.product ?? product.value),
    quantity: computed(() => parseDecimal(typed.value)),
    step: computed(() => stepOf(product.value, data)),
  };
};

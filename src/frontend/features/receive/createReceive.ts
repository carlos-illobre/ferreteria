import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { lineCheck } from "@shared/receive/lineCheck";
import type { DeliveryNote, OpenOrder, ReceivedLine } from "@shared/receive/types";
import type { Product } from "@shared/sell/types";
import type { ReceiveData } from "./api";

// CU-13: take the photo, it is read, the user checks it and confirms (the steps on top of the screen).
// failed: the reading broke or did not answer (RF-GE-09).
export type ReceiveStep = "photo" | "reading" | "failed" | "verify" | "done";

export interface Receive {
  data: ReceiveData;
  step: Signal<ReceiveStep>;
  // What was read; its lines, with the quantities as corrected.
  note: Signal<DeliveryNote | null>;
  lines: Signal<ReceivedLine[]>;
  // The supplier, as read or as corrected; its open order, if it has one.
  supplier: Signal<string>;
  order: ReadonlySignal<OpenOrder | null>;
  // Lines that are not «Coincide»: each one is an anomaly (CU-13 «Anomalías que genera»).
  warnings: ReadonlySignal<number>;
  // Loaded by hand (RF-GE-08, RF-GE-09): no photo, the lines picked with the finder.
  isManual: Signal<boolean>;
  // Confirmed with a supplier and at least one line.
  canConfirm: ReadonlySignal<boolean>;
  products: Signal<Product[]>;
  isShooting: Signal<boolean>;
  isConfirming: Signal<boolean>;
  // The layers: the photo enlarged, a product's photo, the supplier list.
  isZoomed: Signal<boolean>;
  photoId: Signal<string | null>;
  supplierAnchor: Signal<HTMLElement | null>;
}

export const createReceive = (data: ReceiveData): Receive => {
  // Nothing read yet: the screen opens on the photo.
  const supplier = signal("");
  const order = computed(() => data.openOrders[supplier.value] ?? null);
  const lines = signal<ReceivedLine[]>([]);
  return {
    data,
    step: signal<ReceiveStep>("photo"),
    note: signal<DeliveryNote | null>(null),
    lines,
    supplier,
    order,
    warnings: computed(() => lines.value.filter((line) => lineCheck(line, order.value) !== "ok").length),
    isManual: signal(false),
    canConfirm: computed(() => Boolean(supplier.value) && lines.value.length > 0),
    products: signal(data.products),
    isShooting: signal(false),
    isConfirming: signal(false),
    isZoomed: signal(false),
    photoId: signal(null),
    supplierAnchor: signal(null),
  };
};

// CU-13: the signals of Recepción.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { lineCheck } from "@shared/receive/lineCheck";
import type { DeliveryNote, OpenOrder, ReceiveData, ReceivedLine } from "@shared/receive/types";
import type { Product } from "@shared/sell/types";
import type { DeliveryPhoto } from "./mocks/deliveryPhoto";

// CU-13: take the photo, it is read, the user checks it and confirms (the steps on top of the screen).
// failed: the reading broke or did not answer (RF-GE-09).
export type ReceiveStep = "photo" | "reading" | "failed" | "verify" | "done";

export interface Receive {
  data: ReceiveData;
  // The simulated paper (mocks mode); null: the photo taken is shown.
  paper: DeliveryPhoto | null;
  step: Signal<ReceiveStep>;
  // What was read; its lines, with the quantities as corrected.
  note: Signal<DeliveryNote | null>;
  lines: Signal<ReceivedLine[]>;
  // The reading on screen, to confirm or discard (RF-GE-07); null: none, or loaded by hand.
  readingId: Signal<string | null>;
  // The photo taken, to read it again (RF-GE-09) and to show it.
  photo: Signal<Blob | null>;
  // The supplier, as read or as corrected; its open order, if it has one.
  supplier: Signal<string>;
  order: ReadonlySignal<OpenOrder | null>;
  // Lines that are not «Coincide»: each one is an anomaly (CU-13 «Anomalías que genera»).
  warnings: ReadonlySignal<number>;
  // Loaded by hand (RF-GE-08, RF-GE-09): no photo, the lines picked with the finder.
  isManual: Signal<boolean>;
  // Why it cannot be confirmed yet: with a supplier and at least one line, null.
  confirmStop: ReadonlySignal<string | null>;
  // The device's catalog (ADR-0029).
  products: Signal<Product[]>;
  isShooting: Signal<boolean>;
  // The linked phone's camera was asked for and no photo came yet (ADR-0030 §2).
  isPhoneAsked: Signal<boolean>;
  // The phone's own camera, once on: takes its current frame (null while it shows nothing yet).
  grab: Signal<(() => Promise<Blob | null>) | null>;
  // The layers: the photo enlarged, a product's photo, the supplier list.
  isZoomed: Signal<boolean>;
  photoId: Signal<string | null>;
  supplierAnchor: Signal<HTMLElement | null>;
}

export interface ReceiveSources {
  data: ReceiveData;
  paper: DeliveryPhoto | null;
  products: Signal<Product[]>;
}

export const createReceive = ({ data, paper, products }: ReceiveSources): Receive => {
  // Nothing read yet: the screen opens on the photo.
  const supplier = signal("");
  const order = computed(() => data.openOrders[supplier.value] ?? null);
  const lines = signal<ReceivedLine[]>([]);
  return {
    ...{ data, paper, products, step: signal<ReceiveStep>("photo"), note: signal<DeliveryNote | null>(null) },
    ...{ lines, readingId: signal<string | null>(null), photo: signal<Blob | null>(null) },
    ...{ supplier, order },
    warnings: computed(() => lines.value.filter((line) => lineCheck(line, order.value) !== "ok").length),
    isManual: signal(false),
    confirmStop: computed(() => {
      if (!supplier.value) return "Primero elegí el proveedor.";
      return lines.value.length > 0 ? null : "Primero agregá lo que llegó.";
    }),
    isShooting: signal(false),
    isPhoneAsked: signal(false),
    grab: signal(null),
    isZoomed: signal(false),
    photoId: signal(null),
    supplierAnchor: signal(null),
  };
};

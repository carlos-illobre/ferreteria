// CU-13 RF-CO-02 RF-GE-09, ADR-0034 §9: the signals of Recepción.
import { computed, signal, type ReadonlySignal, type Signal } from "@preact/signals";
import { lineCheck } from "@shared/receive/lineCheck";
import type {
  DeliveryNote,
  OpenOrder,
  ReadDeliveryNote,
  ReceiveData,
  ReceivedLine,
  SeenNoteLine,
} from "@shared/receive/types";
import type { Product } from "@shared/sell/types";
import { isUnread } from "@domain/ReceiptUpload/aiSpend";
import { livePhoto, type LivePhoto } from "@domain/LiveReading/livePhoto";
import { seenOnSheet } from "@domain/LiveReading/seenOnSheet";
import type { ReadLine, SeenLine, SheetRow } from "@domain/LiveReading/readLines";
import type { DeliveryPhoto } from "./mocks/deliveryPhoto";

// CU-13: take the photo, it is read, the user checks it and confirms (the steps on top of the screen).
// failed: the reading broke or did not answer (RF-GE-09).
export type ReceiveStep = "photo" | "reading" | "failed" | "verify" | "done";

// A line on the screen, and as its photo said it.
export type NoteRow = ReceivedLine & SheetRow;
export type NoteLine = ReceivedLine & ReadLine;

// How the lines of the photo are: cut, they may not be all, and nothing is confirmed until the person says so («Dejar lo leído»: kept)
// or it is read again. none: nothing was read.
export type NoteSheet = "none" | "cut" | "kept" | "read";

export interface Receive extends LivePhoto<SeenNoteLine, ReadDeliveryNote> {
  data: ReceiveData;
  // The simulated paper (mocks mode); null: the photo taken is shown.
  paper: DeliveryPhoto | null;
  step: Signal<ReceiveStep>;
  // What was read; its lines, with the quantities as corrected.
  note: Signal<DeliveryNote | null>;
  lines: Signal<NoteRow[]>;
  sheet: Signal<NoteSheet>;
  // The lines the photo gave, and its rows then; and how many of a cut one went because the next photo was of another delivery note.
  seen: Signal<SeenLine<NoteLine>[]>;
  dropped: Signal<number>;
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

const wait = (): string =>
  isUnread()
    ? "Esperá a que se guarde la foto."
    : "Esperá a que se termine de leer el remito o tocá «Dejar de leer».";
const ANSWER = "La lectura se cortó: primero tocá «Reintentar» o «Dejar lo leído».";

type Stoppable = Pick<Receive, "step" | "sheet" | "supplier" | "lines"> & Parameters<typeof seenOnSheet>[0];

// Nothing is confirmed while it is read, nor cut without the person having answered it.
const readingStop = ({ step, sheet, ...onSheet }: Stoppable): string | null => {
  if (step.value === "reading") return wait();
  return sheet.value === "cut" && seenOnSheet(onSheet).length > 0 ? ANSWER : null;
};

const formStop = ({ supplier, lines }: Stoppable): string | null => {
  if (!supplier.value) return "Primero elegí el proveedor.";
  return lines.value.length > 0 ? null : "Primero agregá lo que llegó.";
};

export const createReceive = ({ data, paper, products }: ReceiveSources): Receive => {
  // Nothing read yet: the screen opens on the photo.
  const supplier = signal("");
  const order = computed(() => data.openOrders[supplier.value] ?? null);
  const lines = signal<NoteRow[]>([]);
  const [step, sheet] = [signal<ReceiveStep>("photo"), signal<NoteSheet>("none")];
  const seen = signal<SeenLine<NoteLine>[]>([]);
  const stoppable = { step, sheet, supplier, lines, rows: lines, seen };
  return {
    ...livePhoto<SeenNoteLine, ReadDeliveryNote>(),
    ...{ data, paper, products, step, note: signal<DeliveryNote | null>(null) },
    ...{ sheet, seen, dropped: signal(0) },
    ...{ lines, readingId: signal<string | null>(null), photo: signal<Blob | null>(null) },
    ...{ supplier, order },
    warnings: computed(() => lines.value.filter((line) => lineCheck(line, order.value) !== "ok").length),
    isManual: signal(false),
    confirmStop: computed(() => readingStop(stoppable) ?? formStop(stoppable)),
    grab: signal(null),
    isZoomed: signal(false),
    photoId: signal(null),
    supplierAnchor: signal(null),
  };
};

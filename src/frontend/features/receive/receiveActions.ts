// CU-13 CU-18 RF-CO-02 RF-CO-04 RF-CO-07 RF-GE-05 RF-GE-07 RF-GE-09 RF-GE-10 RNF-08 RF-US-22 ADR-0030 §2
import { countText } from "@modules/es-ar/shared/countText";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { showToast } from "@modules/ui-kit/client/ui/Toast/showToast";
import { canDo } from "@domain/Access/canDo";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { productEdits } from "@domain/ProductEdits/productEdits";
import { anomalySeerOf } from "@shared/anomalies/anomalyCatalog";
import { unitsToStock } from "@shared/receive/unitsToStock";
import type { Product } from "@shared/sell/types";
import { askPhonePhoto, discardReading, readDeliveryNote, saveReceiving } from "./api";
import type { Receive } from "./createReceive";
import { addManualLine, setManualNumber, startManual } from "./manualReceive";
import { receivingOf } from "./receivingOf";

export interface ReceiveActions {
  // «Sacar la foto»: the phone's own camera, or the linked phone's for the computer (false: none is connected).
  shoot: (isPhoneLinked: boolean) => void;
  // Reads the photo given, or the last one again; failing or not answering leaves «No se pudo leer la foto»
  // (RF-GE-09).
  read: (photo?: Blob) => Promise<void>;
  retake: () => void;
  // «Cargar a mano» (RF-GE-08, RF-GE-09), and a product found to add as a line.
  manual: () => void;
  addLine: (product: Product) => void;
  // The delivery note's number, typed by hand (optional).
  setNumber: (number: string) => void;
  stepLine: (index: number, direction: 1 | -1) => void;
  // Opens the supplier list next to what was tapped, to correct a supplier read wrong.
  pickSupplier: (event: MouseEvent) => void;
  // go: to open Anomalías from the toast.
  confirm: (go: (path: string) => void) => void;
  // RF-IN-11: a product's new photo, taken from its line.
  savePhoto: (productId: string, photoUrl: string | null) => void;
  // ADR-0030 §2: a photo the linked phone took; used while the screen waits for one.
  takePhoto: (photo: Blob) => void;
  // RF-GE-07: leaving the screen discards the reading not confirmed, and closes the phone's camera if it was asked.
  leave: () => void;
}

const phoneCameraFailed = "No se pudo abrir la cámara del celular";

// RF-GE-07: what was read and not confirmed is discarded, so its photo is deleted.
const discard = (receive: Receive): void => {
  const readingId = receive.readingId.value;
  receive.readingId.value = null;
  if (readingId) void discardReading(readingId).catch(() => undefined);
};

// ADR-0030 §2: the linked phone's camera opens; the photo it takes arrives by itself (takePhoto).
const askPhone = (receive: Receive, isPhoneLinked: boolean): void => {
  if (!isPhoneLinked) return void showToast({ text: phoneCameraFailed, icon: "smartphone" });
  receive.isShooting.value = true;
  receive.isPhoneAsked.value = true;
  void askPhonePhoto(true)
    .catch(() => showToast({ text: phoneCameraFailed, icon: "smartphone" }))
    .finally(() => (receive.isShooting.value = false));
};

const shootWith = (receive: Receive, isPhoneLinked: boolean, read: (photo: Blob) => Promise<void>): void => {
  const grab = receive.grab.value;
  if (!grab) return askPhone(receive, isPhoneLinked);
  void grab().then((photo) => photo && read(photo));
};

// RF-AN-04: who sees what a receiving leaves in Anomalías (receivingAnomalies): the lines that do not match open one of
// these kinds.
const canSeeWarnings = (): boolean =>
  canDo(...(["receivingDifference", "invoicePrice", "provisionalProduct"] as const).map(anomalySeerOf));

// RNF-08 ADR-0027 §3: the goods show as received at once and are sent 5 s later; «Deshacer» takes the delivery
// note back to revision before anything reached the server.
const confirmWithUndo = (receive: Receive, go: (path: string) => void): void => {
  const [warnings, units, receiving] = [
    receive.warnings.value,
    unitsToStock(receive.lines.value),
    receivingOf(receive),
  ];
  const readingId = receive.readingId.value;
  receive.readingId.value = null;
  // The menu counts only what the person sees.
  const seen = canSeeWarnings() ? warnings : 0;
  openAnomalyCount.value += seen;
  receive.step.value = "done";
  sendWithUndo({
    toast: {
      text: `Se sumaron ${units} unidades al stock · ${countText(warnings, "aviso")} en Anomalías`,
      isOk: true,
      undoneText: "Se sacaron esas unidades del stock: el remito volvió a revisión",
      ...(canSeeWarnings() && { action: { label: "Ver", onClick: () => go("/anomalies") } }),
    },
    send: (key) => saveReceiving(receiving, key),
    undo: () => {
      openAnomalyCount.value -= seen;
      receive.readingId.value = readingId;
      receive.step.value = "verify";
    },
    failedText: `No se pudo sumar al stock el remito de ${receiving.supplier}`,
    savedText: `Se sumó al stock el remito de ${receiving.supplier}`,
  });
};

// CU-13 step 2: what the photo said, to check it; a failure leaves «No se pudo leer la foto» (RF-GE-09). With no AI
// chosen it is not read: it is typed by hand beside the photo, which waits to be an example (RF-GE-10).
const reader =
  (receive: Receive) =>
  async (photo = receive.photo.value): Promise<void> => {
    if (!photo) return;
    receive.photo.value = photo;
    receive.step.value = "reading";
    await readDeliveryNote(photo).then(
      ({ readingId, ...note }) => {
        if (aiSpend.value === "notChosen") {
          startManual(receive);
          receive.readingId.value = readingId;
          return;
        }
        receive.note.value = note;
        receive.lines.value = note.lines;
        receive.supplier.value = note.supplier;
        receive.readingId.value = readingId;
        receive.isManual.value = false;
        receive.step.value = "verify";
      },
      () => (receive.step.value = "failed"),
    );
  };

export const receiveActions = (receive: Receive): ReceiveActions => {
  const edits = productEdits(receive.products);
  const read = reader(receive);
  return {
    shoot: (isPhoneLinked) => shootWith(receive, isPhoneLinked, read),
    read,
    retake: () => {
      discard(receive);
      receive.isManual.value = false;
      receive.step.value = "photo";
    },
    manual: () => {
      discard(receive);
      startManual(receive);
    },
    addLine: (product) => addManualLine(receive, product),
    setNumber: (number) => setManualNumber(receive, number),
    stepLine: (index, direction) => {
      receive.lines.value = receive.lines.value.map((line, at) =>
        at === index ? { ...line, quantity: Math.max(0, line.quantity + direction) } : line,
      );
    },
    pickSupplier: (event) => (receive.supplierAnchor.value = event.currentTarget as HTMLElement),
    confirm: (go) => confirmWithUndo(receive, go),
    savePhoto: edits.savePhoto,
    takePhoto: (photo) => {
      receive.isPhoneAsked.value = false;
      if (receive.step.value === "photo") void read(photo);
    },
    leave: () => {
      discard(receive);
      if (receive.isPhoneAsked.value) void askPhonePhoto(false).catch(() => undefined);
    },
  };
};

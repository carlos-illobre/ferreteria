// CU-13 CU-18 RF-CO-02 RF-CO-04 RF-CO-07 RF-GE-05 RF-GE-07 RF-GE-09 RF-GE-10 RNF-08 RF-US-22
import { countText } from "@modules/es-ar/shared/countText";
import { sendWithUndo } from "@modules/ui-kit/client/ui/Toast/sendWithUndo";
import { canDo } from "@domain/Access/canDo";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { productEdits } from "@domain/ProductEdits/productEdits";
import { anomalySeerOf } from "@shared/anomalies/anomalyCatalog";
import { unitsToStock } from "@shared/receive/unitsToStock";
import type { LineOption } from "@shared/receive/types";
import type { Product } from "@shared/sell/types";
import { saveReceiving } from "./api";
import type { NoteRow, Receive } from "./createReceive";
import { confirmOption, leaveOption, pickOption } from "./lineProduct";
import { addManualLine, setManualNumber, startManual } from "./manualReceive";
import { backToNote, discardNote, keepRead, leaveNote, readNotePhoto, retakeNote } from "./noteReading";
import { receivingOf } from "./receivingOf";

export interface ReceiveActions {
  // «Sacar la foto» on the phone, with its own camera (the computer, domain/PhotoWindow).
  shoot: () => void;
  // Reads the photo given, or the last one again; failing or not answering leaves «No se pudo leer la foto»
  // (RF-GE-09).
  read: (photo?: Blob) => Promise<void>;
  // «Dejar lo leído», of a note that was cut.
  keep: () => void;
  // «Sacar otra»; the lines of a cut one wait, and «Volver a lo leído» goes back to them.
  retake: () => void;
  back: () => void;
  // «Cargar a mano» (RF-GE-08, RF-GE-09), and a product found to add as a line.
  manual: () => void;
  addLine: (product: Product) => void;
  // The delivery note's number, typed by hand (optional).
  setNumber: (number: string) => void;
  stepLine: (index: number, direction: 1 | -1) => void;
  // RF-CO-10: one of the products like what a line says; the one chosen is right; or it is not that one.
  pickOption: (id: number, option: LineOption) => void;
  confirmOption: (id: number) => void;
  leaveOption: (row: NoteRow) => void;
  // Opens the supplier list next to what was tapped, to correct a supplier read wrong.
  pickSupplier: (event: MouseEvent) => void;
  // go: to open Anomalías from the toast.
  confirm: (go: (path: string) => void) => void;
  // RF-IN-11: a product's new photo, taken from its line.
  savePhoto: (productId: string, photoUrl: string | null) => void;
  // RF-GE-07: leaving the screen discards the reading not confirmed.
  leave: () => void;
}

const shootWith = (receive: Receive, read: (photo: Blob) => Promise<void>): void =>
  void receive.grab.value?.().then((photo) => photo && read(photo));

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

export const receiveActions = (receive: Receive): ReceiveActions => {
  const edits = productEdits(receive.products);
  const read = (photo?: Blob): Promise<void> => readNotePhoto(receive, photo);
  return {
    shoot: () => shootWith(receive, read),
    read,
    keep: () => keepRead(receive),
    retake: () => retakeNote(receive),
    back: () => backToNote(receive),
    manual: () => {
      discardNote(receive);
      startManual(receive);
    },
    addLine: (product) => addManualLine(receive, product),
    setNumber: (number) => setManualNumber(receive, number),
    stepLine: (index, direction) => {
      receive.lines.value = receive.lines.value.map((line, at) =>
        at === index ? { ...line, quantity: Math.max(0, line.quantity + direction) } : line,
      );
    },
    pickOption: (id, option) => pickOption(receive, id, option),
    confirmOption: (id) => confirmOption(receive, id),
    leaveOption: (row) => leaveOption(receive, row),
    pickSupplier: (event) => (receive.supplierAnchor.value = event.currentTarget as HTMLElement),
    confirm: (go) => confirmWithUndo(receive, go),
    savePhoto: edits.savePhoto,
    leave: () => leaveNote(receive),
  };
};

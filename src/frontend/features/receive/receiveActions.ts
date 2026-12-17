// CU-13 CU-18 RF-CO-02 RF-CO-04 RF-CO-07 RF-GE-07 RF-GE-09 RNF-08
import { countText } from "@lib/format/countText";
import { showToast } from "@lib/ui/index";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { productEdits } from "@domain/ProductEdits/productEdits";
import { unitsToStock } from "@shared/receive/unitsToStock";
import type { DeliveryNote } from "@shared/receive/types";
import type { Product } from "@shared/sell/types";
import { handInvoice, readDeliveryNote, saveReceiving, takeDeliveryPhoto } from "./api";
import type { Receive } from "./createReceive";
import { invoiceOf } from "./invoiceOf";
import { addManualLine, setManualNumber, startManual } from "./manualReceive";

export interface ReceiveActions {
  // The linked phone takes the photo («Sacar la foto»), or a file is uploaded.
  shoot: () => void;
  // A reading that fails or does not answer leaves «No se pudo leer la foto» (RF-GE-09).
  read: () => Promise<void>;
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
  // A product's new photo, taken from its line (only in the screen).
  savePhoto: (productId: string, photoUrl: string | null) => void;
}

const applyNote = (receive: Receive, note: DeliveryNote): void => {
  receive.note.value = note;
  receive.lines.value = note.lines;
  receive.supplier.value = note.supplier;
  receive.isManual.value = false;
  receive.step.value = "verify";
};

// RNF-08: confirming offers «Deshacer», which takes the units out and the invoice back.
const confirmed = (receive: Receive, go: (path: string) => void): void => {
  const warnings = receive.warnings.value;
  const units = unitsToStock(receive.lines.value);
  const note = receive.note.value as DeliveryNote;
  const invoice = note.invoice && invoiceOf(note, receive.supplier.value, receive.data.today);
  const takeBack = invoice ? handInvoice(invoice) : () => undefined;
  openAnomalyCount.value += warnings;
  receive.step.value = "done";
  showToast({
    text: `Se sumaron ${units} unidades al stock · ${countText(warnings, "aviso")} en Anomalías`,
    isOk: true,
    onUndo: () => {
      takeBack();
      openAnomalyCount.value -= warnings;
      receive.step.value = "verify";
    },
    undoneText: "Se sacaron esas unidades del stock: el remito volvió a revisión",
    action: { label: "Ver", onClick: () => go("/anomalies") },
  });
};

export const receiveActions = (receive: Receive): ReceiveActions => {
  const read = async (): Promise<void> => {
    receive.step.value = "reading";
    await readDeliveryNote().then(
      (note) => applyNote(receive, note),
      () => (receive.step.value = "failed"),
    );
  };
  return {
    shoot: () => {
      receive.isShooting.value = true;
      void takeDeliveryPhoto().then(() => {
        receive.isShooting.value = false;
        void read();
      });
    },
    read,
    retake: () => {
      receive.isManual.value = false;
      receive.step.value = "photo";
    },
    manual: () => startManual(receive),
    addLine: (product) => addManualLine(receive, product),
    setNumber: (number) => setManualNumber(receive, number),
    stepLine: (index, direction) => {
      receive.lines.value = receive.lines.value.map((line, at) =>
        at === index ? { ...line, quantity: Math.max(0, line.quantity + direction) } : line,
      );
    },
    pickSupplier: (event) => (receive.supplierAnchor.value = event.currentTarget as HTMLElement),
    confirm: (go) => {
      receive.isConfirming.value = true;
      void saveReceiving().then(() => {
        receive.isConfirming.value = false;
        confirmed(receive, go);
      });
    },
    savePhoto: (productId, photoUrl) => productEdits(receive.products).patch(productId, { photoUrl }),
  };
};

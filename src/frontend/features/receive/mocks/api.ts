// The mock backend (ADR-0046): mocks mode puts it in place of api.ts, with these same exports.
import { mockDelay } from "@lib/dev/mockDelay";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { suppliers } from "@domain/mocks/suppliers";
import { today } from "@domain/mocks/today";
import type { ReadDeliveryNote, ReceiveData, ReceivingSaved, SaveReceiving } from "@shared/receive/types";
import { deliveryPhoto, type DeliveryPhoto } from "./deliveryPhoto";
import { erpaDeliveryNote } from "./erpaDeliveryNote";

export type { ReceiveData };

export const getReceiveData = async (): Promise<ReceiveData> => ({
  suppliers,
  openOrders: { ERPA: { id: "P-0042", status: "sent" } },
  today,
  spend: "ok",
});

// The photo of ERPA's delivery note, simulated.
export const deliveryPaper = (): DeliveryPhoto | null => deliveryPhoto;

// The phone's camera is the simulated paper (no live image): «Sacar la foto» goes on as on the computer.
export const receiveCameraSample = (): CameraSample | null => ({ scene: "", photo: "", code: "" });

// Reading the photo takes a moment (ADR-0034); the mock always reads ERPA's delivery note.
export const readDeliveryNote: (photo: Blob) => Promise<ReadDeliveryNote> = async () =>
  mockDelay(2600, { ...erpaDeliveryNote, readingId: null });

export const discardReading: (readingId: string) => Promise<void> = async () => undefined;

// The invoice that came with the goods goes to Facturas, to be paid (RF-CO-04).
export const saveReceiving: (receiving: SaveReceiving, key: string) => Promise<ReceivingSaved> = async ({
  supplier,
  number,
  invoice,
}) => {
  if (invoice) {
    const handed = { ...invoice, id: `${supplier}-${invoice.number}`, supplier, paidDate: null };
    receivedInvoices.value = [
      { ...handed, deliveryNote: number, receivedDate: today },
      ...receivedInvoices.value,
    ];
  }
  return { receivingId: "received-1", orderStatus: null };
};

let onPhoto: ((photo: Blob) => void) | null = null;

// The linked phone takes the photo («Sacar la foto»): it shows up a moment later.
export const askPhonePhoto = async (isOpen: boolean): Promise<void> => {
  if (!isOpen) return;
  await mockDelay(700);
  onPhoto?.(new Blob([], { type: "image/webp" }));
};

export const listenPhonePhoto = (listener: (photo: Blob) => void): (() => void) => {
  onPhoto = listener;
  return () => (onPhoto = null);
};

// The computer never asks the mock phone.
export const listenAskPhoto: (listener: (isOpen: boolean) => void) => () => void = () => () => undefined;

export const shrinkPhonePhoto = async (photo: Blob): Promise<Blob> => photo;

export const sendPhonePhoto: (shrunk: Blob, key: string) => Promise<void> = async () => undefined;

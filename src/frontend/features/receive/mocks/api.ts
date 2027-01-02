// The mock backend (ADR-0046): mocks mode puts it in place of api.ts, with these same exports.
import { mockDelay } from "@lib/dev/mockDelay";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { suppliers } from "@domain/mocks/suppliers";
import { today } from "@domain/mocks/today";
import type { ReadingStage } from "@shared/reading/types";
import type {
  ReadDeliveryNote,
  ReceiveData,
  ReceivingSaved,
  SaveReceiving,
  SeenNoteLine,
} from "@shared/receive/types";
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

// The phone's camera is the simulated paper (no live image).
export const receiveCameraSample = (): CameraSample | null => ({ scene: "", photo: "", code: "" });

// Reading the photo takes a moment (ADR-0034); the mock always reads ERPA's delivery note, line by line.
export const readDeliveryNote = async (
  _photo: Blob,
  onStage: (stage: ReadingStage<SeenNoteLine>) => void,
): Promise<ReadDeliveryNote> => {
  const { lines, supplier, number, date, takenAt } = erpaDeliveryNote;
  onStage({ stage: "looking" });
  for (const [at, line] of lines.entries()) {
    await mockDelay(500);
    onStage({ stage: "element", element: { supplier, number, date, takenAt, line }, count: at + 1 });
  }
  return mockDelay(600, { ...erpaDeliveryNote, readingId: null });
};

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

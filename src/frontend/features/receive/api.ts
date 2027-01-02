// CU-13 CU-18 RF-CO-02 RF-CO-04 RF-CO-07: Recepción against the backend (ADR-0028); mocks/api.ts has the
// same exports. The products are the device's catalog (ADR-0029); a product's photo, domain/ProductEdits.
import { http } from "@lib/http/http";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { type OnStage, readPhoto } from "@domain/ReceiptUpload/readPhoto";
import type {
  DeliveryNote,
  ReadDeliveryNote,
  ReceiveData,
  ReceivingSaved,
  SaveReceiving,
  SeenNoteLine,
} from "@shared/receive/types";
import type { DeliveryPhoto } from "./mocks/deliveryPhoto";

export { discardReading } from "@domain/ReceiptUpload/discardReading";

export type { ReceiveData };

export const getReceiveData = (): Promise<ReceiveData> => http.get("/api/receive/receive");

// The simulated paper of the photo (mocks mode); here the photo itself is shown.
export const deliveryPaper = (): DeliveryPhoto | null => null;

// ADR-0035: the phone's own camera; mocks mode simulates one.
export const receiveCameraSample = (): CameraSample | null => null;

// ADR-0034: the photo shrunk and read; what it says comes linked to the catalog and the open order. Not read (no AI
// chosen, RF-GE-10): an empty note, which the screen types by hand. Its lines come to onStage as they are read (ADR-0034 §9).
const unreadNote: DeliveryNote = {
  supplier: "",
  number: "",
  date: "",
  takenAt: "",
  lines: [],
  invoice: null,
};

export const readDeliveryNote = async (
  photo: Blob,
  onStage: OnStage<SeenNoteLine>,
): Promise<ReadDeliveryNote> => {
  const { readingId, document } = await readPhoto<DeliveryNote, SeenNoteLine>(
    "/api/receive/read",
    photo,
    onStage,
  );
  return { ...(document ?? unreadNote), readingId };
};

// CU-13 step 4: sent once «Deshacer» is gone (ADR-0027 §3); «Reintentar» sends it with the same key.
export const saveReceiving = (receiving: SaveReceiving, key: string): Promise<ReceivingSaved> =>
  http.post("/api/receive/save", receiving, key);

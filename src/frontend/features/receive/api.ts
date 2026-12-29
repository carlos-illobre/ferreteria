// CU-13 CU-18 RF-CO-02 RF-CO-04 RF-CO-07 ADR-0030 §2: Recepción against the backend (ADR-0028); mocks/api.ts has the
// same exports. The products are the device's catalog (ADR-0029); a product's photo, domain/ProductEdits.
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { http } from "@lib/http/http";
import { imageSizes } from "@lib/image/imageSizes";
import { shrinkImage } from "@lib/image/shrinkImage";
import type { CameraSample } from "@domain/CameraSample/CameraSample";
import { readPhoto } from "@domain/ReceiptUpload/readPhoto";
import type { ServerEvents } from "@shared/events/types";
import type {
  DeliveryNote,
  ReadDeliveryNote,
  ReceiveData,
  ReceivingSaved,
  SaveReceiving,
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
// chosen, RF-GE-10): an empty note, which the screen types by hand.
const unreadNote: DeliveryNote = {
  supplier: "",
  number: "",
  date: "",
  takenAt: "",
  lines: [],
  invoice: null,
};

export const readDeliveryNote = async (photo: Blob): Promise<ReadDeliveryNote> => {
  const { readingId, document } = await readPhoto<DeliveryNote>("/api/receive/read", photo);
  return { ...(document ?? unreadNote), readingId };
};

// CU-13 step 4: sent once «Deshacer» is gone (ADR-0027 §3); «Reintentar» sends it with the same key.
export const saveReceiving = (receiving: SaveReceiving, key: string): Promise<ReceivingSaved> =>
  http.post("/api/receive/save", receiving, key);

// ADR-0030 §2, on the computer: the user's phone opens its camera for the delivery note, or closes it; the photo it
// takes arrives to `listener`.
export const askPhonePhoto = async (isOpen: boolean): Promise<void> => {
  await http.post("/api/receive/askPhoto", { isOpen });
};

export const listenPhonePhoto = (listener: (photo: Blob) => void): (() => void) =>
  listenServerEvent<ServerEvents["deliveryPhoto"]>("deliveryPhoto", ({ photo }) => {
    const bytes = Uint8Array.from(atob(photo), (char) => char.charCodeAt(0));
    listener(new Blob([bytes], { type: "image/webp" }));
  });

// On the phone: the computer's ask, and the photo taken for it (ADR-0026 §1: shrunk first).
export const listenAskPhoto = (listener: (isOpen: boolean) => void): (() => void) =>
  listenServerEvent<ServerEvents["askPhoto"]>("askPhoto", ({ isOpen }) => listener(isOpen));

export const shrinkPhonePhoto = (photo: Blob): Promise<Blob> => shrinkImage(photo, imageSizes.document);

export const sendPhonePhoto = async (shrunk: Blob, key: string): Promise<void> => {
  await http.upload("/api/receive/phonePhoto", shrunk, key);
};

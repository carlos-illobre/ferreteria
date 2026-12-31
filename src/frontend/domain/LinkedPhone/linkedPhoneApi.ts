// RF-US-06 (ADR-0030 §2 §3): what one user's devices tell each other through the server: whether the phone is
// connected, the computer's ask for a scan and the code the phone read, or for a product's photo (RF-IN-11). Mocks mode puts mocks/linkedPhoneApi.ts in
// its place.
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { http } from "@lib/http/http";
import { imageSizes } from "@lib/image/imageSizes";
import { shrinkImage } from "@lib/image/shrinkImage";
import { webpFromBase64 } from "@lib/image/webpFromBase64";
import type { ServerEvents } from "@shared/events/types";
import type { Account } from "@shared/login/types";

// A state: listening after the channel opened still gets what the server said then.
export const listenPresence = (listener: (presence: ServerEvents["presence"]) => void): (() => void) =>
  listenServerEvent("presence", listener, { isState: true });

// The phone is the signed-in user's own: «Celular de <name>».
export const getOwner = async (): Promise<string> =>
  (await http.get<Account>("/api/login/account")).account.name;

// On the computer: the phone's camera opens for it, or closes.
export const askPhoneScan = async (isOpen: boolean): Promise<void> => {
  await http.post("/api/catalog/phoneScan", { isOpen });
};

export const listenScan = (listener: (code: string) => void): (() => void) =>
  listenServerEvent<ServerEvents["scan"]>("scan", ({ code }) => listener(code));

// On the phone: the computer's ask, and the code read for it.
export const listenPhoneScan = (listener: (isOpen: boolean) => void): (() => void) =>
  listenServerEvent<ServerEvents["phoneScan"]>("phoneScan", ({ isOpen }) => listener(isOpen));

export const sendScan = async (code: string, key: string): Promise<void> => {
  await http.post("/api/catalog/scan", { code }, key);
};

// RF-IN-11, on the computer: the phone's camera opens for the photo of a product, or that ask ends (null). The photo
// arrives with the ask's id; null: the phone's camera was closed without one.
export const askProductPhoto = async (id: string, productId: string | null): Promise<void> => {
  await http.post("/api/catalog/askProductPhoto", { id, productId });
};

export interface SentPhoto {
  id: string;
  photo: Blob | null;
}

export const listenProductPhoto = (listener: (sent: SentPhoto) => void): (() => void) =>
  listenServerEvent<ServerEvents["productPhoto"]>("productPhoto", ({ id, photo }) =>
    listener({ id, photo: photo === null ? null : webpFromBase64(photo) }),
  );

// On the phone: the computer's ask, and the photo taken for it (ADR-0026 §1: shrunk first), or null: closed without one.
export const listenAskProductPhoto = (
  listener: (ask: ServerEvents["askProductPhoto"]) => void,
): (() => void) => listenServerEvent("askProductPhoto", listener);

export const shrinkProductPhoto = (photo: Blob): Promise<Blob> => shrinkImage(photo, imageSizes.product);

// It goes up as any product's photo does; the server passes it on to the computer and does not keep it.
export const uploadProductPhoto = async (shrunk: Blob): Promise<string> =>
  (await http.upload<{ file: string }>("/api/catalog/photo", shrunk)).file;

export const sendProductPhoto = async (id: string, file: string | null, key: string): Promise<void> => {
  await http.post("/api/catalog/productPhoto", { id, file }, key);
};

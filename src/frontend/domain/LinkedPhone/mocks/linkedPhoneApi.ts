// Mocks mode (ADR-0046): the user's phone is connected; the simulated camera reads for the computer
// (BarcodeScanner useScanRead), so nothing is asked nor heard; the photo of a product arrives a moment after it is asked. ?celular=none: no phone is connected.
import { linkedPhoneOwner } from "../../mocks/linkedPhoneOwner";
import { mockDelay } from "@lib/dev/mockDelay";
import type { ServerEvents } from "@shared/events/types";
import type { SentPhoto } from "../linkedPhoneApi";

const hasPhone = (): boolean => new URLSearchParams(globalThis.location?.search).get("celular") !== "none";

const stop = (): void => undefined;

export const listenPresence = (listener: (presence: ServerEvents["presence"]) => void): (() => void) => {
  listener({ isPhoneConnected: hasPhone(), isComputerConnected: true });
  return stop;
};

export const getOwner = async (): Promise<string> => linkedPhoneOwner;

export const askPhoneScan: (isOpen: boolean) => Promise<void> = async () => undefined;

export const listenScan: (listener: (code: string) => void) => () => void = () => stop;

export const listenPhoneScan: (listener: (isOpen: boolean) => void) => () => void = () => stop;

export const sendScan: (code: string, key: string) => Promise<void> = async () => undefined;

// An invented photo: a tin on a counter.
const drawing =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60"><rect width="80" height="60" fill="#c9b79c"/><rect y="44" width="80" height="16" fill="#8d7556"/><rect x="29" y="16" width="22" height="32" rx="2" fill="#2f6f8f"/><rect x="29" y="24" width="22" height="12" fill="#f2efe6"/></svg>';

let onPhoto: ((sent: SentPhoto) => void) | null = null;

export const askProductPhoto = async (id: string, productId: string | null): Promise<void> => {
  if (productId === null) return;
  await mockDelay(2400);
  onPhoto?.({ id, photo: new Blob([drawing], { type: "image/svg+xml" }) });
};

export const listenProductPhoto = (listener: (sent: SentPhoto) => void): (() => void) => {
  onPhoto = listener;
  return () => (onPhoto = null);
};

export const listenAskProductPhoto: (
  listener: (ask: ServerEvents["askProductPhoto"]) => void,
) => () => void = () => stop;

export const shrinkProductPhoto = async (photo: Blob): Promise<Blob> => photo;

export const uploadProductPhoto: (shrunk: Blob) => Promise<string> = async () => "photo.webp";

export const sendProductPhoto: (id: string, file: string | null, key: string) => Promise<void> = async () =>
  undefined;

// CU-13 RF-IN-11 ADR-0028 §6 (S11 S-4): one photo for the computer, however many times it is tried: shrunk once, so every
// try sends the same bytes with the same key, and the computer gets it once.
import { sameKey } from "@modules/ui-kit/client/ui/Toast/sameKey";

export interface PhotoWay {
  shrink: (photo: Blob) => Promise<Blob>;
  send: (shrunk: Blob, key: string) => Promise<void>;
}

export const photoSend = (photo: Blob, { shrink, send }: PhotoWay): (() => Promise<void>) => {
  const shrunk = shrink(photo);
  return sameKey(async (key) => send(await shrunk, key));
};

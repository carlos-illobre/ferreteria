// CU-13 ADR-0028 §6 (S11 S-4): one photo for the computer, however many times it is tried: shrunk once, so every try sends the
// same bytes with the same key, and the computer gets it once.
import { sameKey } from "@modules/ui-kit/client/ui/Toast/sameKey";
import { sendPhonePhoto, shrinkPhonePhoto } from "./api";

export const photoSend = (photo: Blob): (() => Promise<void>) => {
  const shrunk = shrinkPhonePhoto(photo);
  return sameKey(async (key) => sendPhonePhoto(await shrunk, key));
};

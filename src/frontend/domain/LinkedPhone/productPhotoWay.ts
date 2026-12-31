// RF-IN-11 ADR-0028 §6: how a photo goes to the ask of the computer it was taken for: uploaded once however many times it is
// tried; only a server that no longer has it (it passed it on, or its daily sweep took it) makes it go up again.
import { HttpError } from "@lib/http/HttpError";
import { sendProductPhoto, shrinkProductPhoto, uploadProductPhoto } from "./linkedPhoneApi";
import type { PhotoWay } from "./photoSend";

export const productPhotoWay = (askId: string): PhotoWay => {
  let file: string | null = null;
  return {
    shrink: shrinkProductPhoto,
    send: async (shrunk, key) => {
      file ??= await uploadProductPhoto(shrunk);
      try {
        await sendProductPhoto(askId, file, key);
      } catch (error) {
        if (error instanceof HttpError && error.status === 400) file = null;
        throw error;
      }
    },
  };
};

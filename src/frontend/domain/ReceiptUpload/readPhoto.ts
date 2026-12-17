// CU-18 RF-GE-08 RF-GE-09, ADR-0026 §1, ADR-0034 §5: a document photo sent to the read route of its screen,
// shrunk to WebP on the device. Retrying the same photo sends the same Idempotency-Key, so the server never
// pays twice for it; the answer (or the cap reached) keeps the month's AI spending current.
import { http } from "@lib/http/http";
import { HttpError } from "@lib/http/HttpError";
import { imageSizes } from "@lib/image/imageSizes";
import { shrinkImage } from "@lib/image/shrinkImage";
import type { PhotoReading } from "@shared/reading/types";
import { aiSpend } from "./aiSpend";

const keys = new WeakMap<Blob, string>();

const keyOf = (photo: Blob): string => {
  const key = keys.get(photo) ?? crypto.randomUUID();
  keys.set(photo, key);
  return key;
};

export const readPhoto = async <T>(path: string, photo: Blob): Promise<PhotoReading<T>> => {
  try {
    const shrunk = await shrinkImage(photo, imageSizes.document);
    const reading = await http.upload<PhotoReading<T>>(path, shrunk, keyOf(photo));
    aiSpend.value = reading.spend;
    return reading;
  } catch (error) {
    if (error instanceof HttpError && error.code === "ai_cap_reached") aiSpend.value = "over";
    throw error;
  }
};

// CU-18 RF-GE-08 RF-GE-09, ADR-0026 §1, ADR-0034 §5: a document photo sent to the read route of its screen,
// shrunk to WebP on the device. Retrying the same photo sends the same Idempotency-Key, so the server never
// pays twice for it, unless the server died halfway: the next try is another reading; the answer (or the cap reached) keeps the month's AI spending current. With onStage (ADR-0034 §9) the screen
// sees how it goes: a preview, that a failure leaves incomplete; what counts is what it returns, the same as without it.
import { http } from "@lib/http/http";
import type { Send } from "@lib/http/send";
import { HttpError } from "@lib/http/HttpError";
import { imageSizes } from "@lib/image/imageSizes";
import { shrinkImage } from "@lib/image/shrinkImage";
import { guardCodes } from "@modules/request-guard/shared/protocol";
import type { PhotoReading, ReadingStage } from "@shared/reading/types";
import { aiSpend } from "./aiSpend";

const keys = new WeakMap<Blob, string>();

const keyOf = (photo: Blob): string => {
  const key = keys.get(photo) ?? crypto.randomUUID();
  keys.set(photo, key);
  return key;
};

const noteFailure = (photo: Blob, { code }: HttpError): void => {
  if (code === "ai_cap_reached") aiSpend.value = "over";
  // Nobody is reading it nor will: its key would only say so.
  if (code === guardCodes.idempotencyUnanswered) keys.delete(photo);
};

export type OnStage<E> = (stage: ReadingStage<E>) => void;

// Its file did not come (no network, a version published meanwhile): the photo is read all the same, unseen.
const liveSend = async (onStage: OnStage<never>): Promise<Send | undefined> => {
  const file = await import("./liveReading").catch(() => null);
  return file?.liveReading(onStage as OnStage<unknown>);
};

// T, what the document says; E, a line of it.
export const readPhoto = async <T, E = unknown>(
  path: string,
  photo: Blob,
  onStage?: OnStage<E>,
): Promise<PhotoReading<T>> => {
  try {
    const [shrunk, send] = await Promise.all([
      shrinkImage(photo, imageSizes.document),
      onStage && liveSend(onStage),
    ]);
    const reading = await http.uploadSeen<PhotoReading<T>>(path, { file: shrunk, send }, keyOf(photo));
    aiSpend.value = reading.spend;
    return reading;
  } catch (error) {
    if (error instanceof HttpError) noteFailure(photo, error);
    throw error;
  }
};

// RF-IN-11 ADR-0030 §2: the ask of the computer the phone's camera is open for, after hearing one: a new one takes its
// place; the end of another one, already left behind, changes nothing.
import type { ServerEvents } from "@shared/events/types";

export interface PhotoAsk {
  id: string;
  productName: string;
}

export const nextPhotoAsk = (
  open: PhotoAsk | null,
  { id, productName }: ServerEvents["askProductPhoto"],
): PhotoAsk | null => {
  if (productName !== null) return { id, productName };
  return open?.id === id ? null : open;
};

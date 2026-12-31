// RF-GE-19 ADR-0030 §2: the ask of the computer the phone's camera is open for, after hearing one: a new one takes its
// place; the end of another one, already left behind, changes nothing.
import type { ServerEvents } from "@shared/events/types";

export type PhotoAsk = Omit<ServerEvents["photoAsk"], "isOpen">;

export const nextPhotoAsk = (
  open: PhotoAsk | null,
  { isOpen, ...heard }: ServerEvents["photoAsk"],
): PhotoAsk | null => {
  if (isOpen) return heard;
  return open?.id === heard.id ? null : open;
};

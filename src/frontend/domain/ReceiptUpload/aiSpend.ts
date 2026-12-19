// The same for every screen that reads photos; each reading's answer keeps it current (readPhoto), and so does
// the data of the screens that read photos.
import { signal } from "@preact/signals";
import type { AiSpend } from "@shared/reading/types";

// RF-GE-08 RNF-23: how much of the month's AI spending cap is used: under 80 %, from 80 % or all of it.
export type { AiSpend };

export const aiSpend = signal<AiSpend>("ok");

// RF-GE-10: no AI is chosen, so no photo is read: the screens do not promise a reading, the photo stays in sight
// to type its data.
export const isUnread = (): boolean => aiSpend.value === "notChosen";

// While a photo not read goes to the server, instead of «Leyendo…».
export const SAVING_PHOTO = "Guardando la foto…";

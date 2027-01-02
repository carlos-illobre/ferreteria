// CU-04 RF-LP-21: how many sheets wait for an answer of whoever imports lists: the number of «Listas de precios» in the menu.
import { signal } from "@preact/signals";

export const unansweredSheets = signal(0);

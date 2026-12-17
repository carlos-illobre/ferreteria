// The same for every screen that reads photos; each reading's answer keeps it current (readPhoto), and so does
// the data of the screens that read photos.
import { signal } from "@preact/signals";
import type { AiSpend } from "@shared/reading/types";

// RF-GE-08 RNF-23: how much of the month's AI spending cap is used: under 80 %, from 80 % or all of it.
export type { AiSpend };

export const aiSpend = signal<AiSpend>("ok");

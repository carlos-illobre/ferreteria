import { signal } from "@preact/signals";

// RF-GE-08 RNF-23: how much of the month's AI spending cap is used: under 80 %, from 80 % or all of it.
export type AiSpend = "ok" | "near" | "over";

// The same for every screen that reads photos; the backend keeps it current (R1).
export const aiSpend = signal<AiSpend>("ok");

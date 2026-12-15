import { signal } from "@preact/signals";

// RF-EM-01, RF-EM-02: an error or an improvement someone reported, with its captures.
export interface SentReport {
  id: string;
  kind: "error" | "idea";
  message: string;
  // The screen it was sent from («Vender»).
  from: string;
  // Who sent it (their e-mail).
  who: string;
  at: Date;
  // The captures' names, in order (the first one is the screen it comes from).
  shots: string[];
}

// The reports sent in this visit, newest first: the frame's dialog adds, Sugerencias shows them.
export const sentReports = signal<SentReport[]>([]);

// What the reading of document photos with AI exchanges with the backend (CU-18, ADR-0034; RF-GE-07 to
// RF-GE-10): the four documents it reads, how much of the month's cap is used and what a read photo answers.

import type { AiProviderId } from "./aiProviders";

// Delivery note (CU-13), supplier invoice (CU-15), notebook page (CU-10) and fixed cost receipt (CU-15).
export type DocumentKind = "deliveryNote" | "invoice" | "notebook" | "receipt";

// RF-US-13: to whom the photos go now, for Privacidad; null: to nobody, with no model chosen or without its key.
export type AiUse = { provider: AiProviderId } | null;

// RF-GE-08 RNF-23: the month's AI spending against its cap: under 80 %, from 80 % or all of it. notChosen
// (RF-GE-10, RF-GE-11): no model is chosen or its key is missing, so photos are not read: they are typed by hand with the
// photo in sight.
export type AiSpend = "ok" | "near" | "over" | "notChosen";

// A read photo: the reading to confirm or discard (its id), what the document says and the spending after it.
// document is null when the photo was not read (RF-GE-10, RF-GE-11).
export interface PhotoReading<T> {
  readingId: string;
  document: T | null;
  spend: AiSpend;
}

// ADR-0034 §9: what the server tells of a photo while it is read. received: it has it whole; looking: the AI has it, nothing read
// yet; writing: it began to say it, of a document without lines; element: one more line of the document, whole, and how many so far. A preview: only the answer counts, and it says how
// the reading ended.
export type ToldStage<E> =
  | { stage: "received" }
  | { stage: "looking" }
  | { stage: "writing" }
  | { stage: "element"; element: E; count: number };

// What a screen shows: also how much of the photo went out, in bytes.
export type ReadingStage<E> = { stage: "sending"; sent: number; total: number } | ToldStage<E>;

// RF-GE-10: an example for the AI test as the owner checks it in Administración: its photo's address, «Remito 2» and
// what was confirmed, in words.
export interface ShownExample {
  id: string;
  photo: string;
  title: string;
  facts: [string, string][];
}

// RF-GE-10, ADR-0052 §2: the kept examples of one kind of document, under its name in plural («Remitos»).
export interface ExampleGroup {
  name: string;
  examples: ShownExample[];
}

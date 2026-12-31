// What the reading of document photos with AI exchanges with the backend (CU-18, ADR-0034; RF-GE-07 to
// RF-GE-10): the four documents it reads, how much of the month's cap is used and what a read photo answers.

import type { AiProviderId } from "./aiProviders";

// Delivery note (CU-13), supplier invoice (CU-15), notebook page (CU-10) and fixed cost receipt (CU-15).
export type DocumentKind = "deliveryNote" | "invoice" | "notebook" | "receipt";

// ADR-0034 §7: whether the provider's account is free (it may use the photos to improve its products) or paid. The key does
// not say it: whoever chooses the model does.
export type AiPlan = "free" | "paid";

// RF-US-13: to whom the photos go now, for Privacidad; null: to nobody, with no model chosen or without its key.
export type AiUse = { provider: AiProviderId; plan: AiPlan } | null;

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

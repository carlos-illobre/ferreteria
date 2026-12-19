// What the reading of document photos with AI exchanges with the backend (CU-18, ADR-0034; RF-GE-07 to
// RF-GE-10): the four documents it reads, how much of the month's cap is used and what a read photo answers.

// Delivery note (CU-13), supplier invoice (CU-15), notebook page (CU-10) and fixed cost receipt (CU-15).
export type DocumentKind = "deliveryNote" | "invoice" | "notebook" | "receipt";

// RF-GE-08 RNF-23: the month's AI spending against its cap: under 80 %, from 80 % or all of it. notChosen
// (RF-GE-10): no AI provider is chosen yet, so photos are not read: they are typed by hand with the photo in sight.
export type AiSpend = "ok" | "near" | "over" | "notChosen";

// A read photo: the reading to confirm or discard (its id), what the document says and the spending after it.
// document is null when no provider is chosen (RF-GE-10): the photo waits to be kept as an example.
export interface PhotoReading<T> {
  readingId: string;
  document: T | null;
  spend: AiSpend;
}

// The reader of document photos (ADR-0034 §2): invented until the provider is chosen (R2b), which replaces this
// file with a fetch to its REST API passing the signal. It answers a fixed document of each kind for a made-up
// thousandth of a dollar, so the cap, the record and the screens work in tests and development.
import type { DocumentKind } from "@shared/reading/types";
import { inventedDocuments } from "./mocks/inventedDocuments";

export interface ReaderAnswer {
  // What the provider answered, to check against the document's schema.
  output: unknown;
  // What the reading cost, in millionths of a US dollar (ADR-0024).
  costUsdE6: number;
}

export interface Reader {
  // The signal aborts the reading after 30 s (RF-GE-09).
  read: (kind: DocumentKind, image: Uint8Array, signal: AbortSignal) => Promise<ReaderAnswer>;
}

export const reader: Reader = {
  read: async (kind) => ({ output: inventedDocuments[kind], costUsdE6: 1000 }),
};

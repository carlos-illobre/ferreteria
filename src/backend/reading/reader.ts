// The reader of document photos (ADR-0034 §2): what each provider's adapter gives (aiAdapters.ts), and the invented one, which
// answers a fixed document of each kind for a made-up thousandth of a dollar, so the cap, the record and the screens
// work in tests and development without a provider.
import type { AiTokens } from "@shared/reading/aiPrice";
import type { DocumentKind } from "@shared/reading/types";
import { inventedDocuments } from "./mocks/inventedDocuments";

export interface ReaderAnswer {
  // What the provider answered, to check against the document's schema; null when it was no document.
  output: unknown;
  // As the provider counts them; none when it does not say.
  tokens?: AiTokens;
  // What the reading cost, in millionths of a US dollar (ADR-0024).
  costUsdE6: number;
}

export interface Reader {
  // The signal aborts the reading after 30 s (RF-GE-09). It rejects with a ReadingFault when the provider did not read.
  read: (kind: DocumentKind, image: Uint8Array, signal: AbortSignal) => Promise<ReaderAnswer>;
}

export const reader: Reader = {
  read: async (kind) => ({
    output: inventedDocuments[kind],
    costUsdE6: 1000,
  }),
};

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
  // What the reading cost, in millionths of a US dollar (ADR-0024); unknown: the provider did not say (RNF-23: the most it may cost).
  costUsdE6: number | "unknown";
}

// ADR-0034 §5 and §9: how whoever asked follows a reading.
export interface ReadingFollow {
  // Aborts it when it was waited for long enough (RF-GE-09).
  signal: AbortSignal;
  // Something came from the provider, though it says nothing yet.
  alive: () => void;
  // Each piece of the document's JSON, as it is written.
  onText: (piece: string) => void;
}

export interface Reader {
  // It rejects with a ReadingFault when the provider did not read.
  read: (kind: DocumentKind, image: Uint8Array, follow: ReadingFollow) => Promise<ReaderAnswer>;
}

export const reader: Reader = {
  read: async (kind, _, { onText }) => {
    onText(JSON.stringify(inventedDocuments[kind]));
    return { output: inventedDocuments[kind], costUsdE6: 1000 };
  },
};

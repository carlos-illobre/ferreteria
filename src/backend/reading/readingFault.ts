// RF-CF-29, ADR-0034 §2: why a provider did not read a photo, as its adapter tells it. Its message is the adapter's own
// words: never the provider's answer nor the failed request's, which could carry the key.
import type { ReadingFailure } from "@shared/reading/aiFigures";
import type { AiTokens } from "@shared/reading/aiPrice";

// What a reading used, as the provider counts it, and what that costs in millionths of a US dollar (ADR-0024).
export interface Spent {
  tokens: AiTokens;
  costUsdE6: number;
}

export class ReadingFault extends Error {
  readonly outcome: ReadingFailure;
  // null: refused, so nothing; unknown: it had begun to answer and did not say (RNF-23: the most it may cost).
  readonly spent: Spent | "unknown" | null;

  constructor(outcome: ReadingFailure, message: string, spent: Spent | "unknown" | null = null) {
    super(message);
    this.name = "ReadingFault";
    this.outcome = outcome;
    this.spent = spent;
  }
}

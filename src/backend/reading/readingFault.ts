// RF-CF-29, ADR-0034 §2: why a provider did not read a photo, as its adapter tells it. Its message is the adapter's own
// words: never the provider's answer nor the failed request's, which could carry the key.
import type { ReadingFailure } from "@shared/reading/aiFigures";

export class ReadingFault extends Error {
  readonly outcome: ReadingFailure;

  constructor(outcome: ReadingFailure, message: string) {
    super(message);
    this.name = "ReadingFault";
    this.outcome = outcome;
  }
}

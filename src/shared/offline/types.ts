// What the server answers of an entry it kept for review (ADR-0060 §5). doneAt: when it was done, as it was recorded;
// what each kind answers has it too.
import type { InferOutput } from "valibot";
import type { discardSchema } from "./schemas";

export interface OfflineKept {
  doneAt: string;
  // The codes of why, all of them.
  reasons: string[];
}

export type DiscardWhy = InferOutput<typeof discardSchema>["why"];

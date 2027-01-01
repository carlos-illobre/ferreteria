// RF-CF-29, RNF-23: one attempt at a photo: how it ended, what it cost and its row. What a provider that had begun to answer
// did not say it spent, and what it may still spend once it is given up, counts as the most it may cost.
import * as v from "valibot";
import type { StartContext } from "@backend/app/featureModules";
import type { ReadingOutcome } from "@shared/reading/aiFigures";
import type { DocumentKind } from "@shared/reading/types";
import type { LiveReading } from "./documentPreview";
import { documentSchemas } from "./documentSchemas";
import type { ReaderAnswer } from "./reader";
import type { ReaderInUse } from "./readerInUse";
import { ReadingFault, type Spent } from "./readingFault";
import { recordAttempt } from "./recordAttempt";
import type { ReadingWatch } from "./watchReading";

export interface ReadingAsked<K extends DocumentKind> {
  use: ReaderInUse;
  kind: K;
  image: Uint8Array;
  photoKey: string;
  // ADR-0034 §9: somebody sees it while it is read.
  live?: LiveReading<K> | undefined;
}

export interface Attempt {
  id: string;
  outcome: ReadingOutcome;
  durationMs: number;
  costUsdE6: number;
  answer: ReaderAnswer | null;
  error: unknown;
}

export interface Following {
  watch: ReadingWatch;
  onText: (piece: string) => void;
  isAutomatic: boolean;
}

// A reader that ignores the signal still cannot keep the employee waiting.
const givenUp = (signal: AbortSignal): Promise<never> =>
  new Promise((_, reject) =>
    signal.addEventListener("abort", () => reject(new Error("timeout")), { once: true }),
  );

const outcomeOf = (error: unknown, { signal, isCut }: ReadingWatch): ReadingOutcome => {
  if (isCut()) return "cut";
  if (signal.aborted) return "timeout";
  return error instanceof ReadingFault ? error.outcome : "error";
};

type Made = Pick<Attempt, "outcome" | "answer" | "error">;

const answered = async (
  { use, kind, image }: ReadingAsked<DocumentKind>,
  { watch, onText }: Following,
): Promise<Made> => {
  const { signal, alive } = watch;
  try {
    const answer = await Promise.race([
      use.reader.read(kind, image, { signal, alive, onText }),
      givenUp(signal),
    ]);
    const outcome = v.is(documentSchemas[kind], answer.output) ? "read" : "unreadable";
    return { outcome, answer, error: null };
  } catch (error) {
    return { outcome: outcomeOf(error, watch), answer: null, error };
  }
};

const nothing = { input: 0, output: 0 };

const answeredSpent = ({ tokens = nothing, costUsdE6 }: ReaderAnswer): ReadingFault["spent"] =>
  costUsdE6 === "unknown" ? costUsdE6 : { tokens, costUsdE6 };

const failedSpent = (error: unknown, isGivenUp: boolean): ReadingFault["spent"] => {
  if (isGivenUp) return "unknown";
  return error instanceof ReadingFault ? error.spent : null;
};

const spentOf = ({ answer, error }: Made, isGivenUp: boolean, mostUsdE6: number): Spent => {
  const spent = answer ? answeredSpent(answer) : failedSpent(error, isGivenUp);
  if (spent === "unknown") return { tokens: nothing, costUsdE6: mostUsdE6 };
  return spent ?? { tokens: nothing, costUsdE6: 0 };
};

export const attemptReading = async (
  run: StartContext,
  asked: ReadingAsked<DocumentKind>,
  following: Following,
): Promise<Attempt> => {
  const started = performance.now();
  const made = await answered(asked, following);
  const durationMs = Math.round(performance.now() - started);
  const spent = spentOf(made, following.watch.signal.aborted, asked.use.mostUsdE6);
  const { isAutomatic } = following;
  const id = await recordAttempt(run, { ...asked, ...made, ...spent, isAutomatic, durationMs });
  return { ...made, id, durationMs, costUsdE6: spent.costUsdE6 };
};

// readDocument(run, asked) (ADR-0034 §2–3, §5; RF-GE-09): reads a document photo, waiting up to 30 s in all, and
// checks the answer against the document's schema. No answer in time is 504 and a failure 502, so the idempotency key is
// freed and «Reintentar» reads again. A service that says it is saturated in the first half of the wait is asked once more
// after a moment: most cuts are short and the person is waiting anyway. Every attempt is noted, that one too (RF-CF-29).
// An answer that does not match the schema was paid all the same, and one that did not come in time may have been
// (RNF-23, ADR-0034 §6: the most it may cost): both come back with their cost and the refusal, without a document. Only a
// failure nobody expects is an error of Anomalías (RF-AN-05): the cuts of the service are told in Claves de servicios.
import * as v from "valibot";
import type { StartContext } from "@backend/app/featureModules";
import { recordFailure } from "@backend/app/recordFailure";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { ReadingOutcome } from "@shared/reading/aiFigures";
import type { DocumentKind } from "@shared/reading/types";
import { documentSchemas, type DocumentOf } from "./documentSchemas";
import type { ReaderAnswer } from "./reader";
import type { ReaderInUse } from "./readerInUse";
import { ReadingFault } from "./readingFault";
import { recordAttempt } from "./recordAttempt";

export const readingTimeoutMs = 30_000;
export const againWithinMs = readingTimeoutMs / 2;
export const againAfterMs = 2000;

export interface ReadingAsked<K extends DocumentKind> {
  use: ReaderInUse;
  kind: K;
  image: Uint8Array;
  photoKey: string;
}

export interface DocumentRead<K extends DocumentKind> {
  id: string;
  // Or why there is none.
  document: DocumentOf<K> | ApiError;
  // The provider answered, or may charge it all the same: it counts in the month.
  isCharged: boolean;
  costUsdE6: number;
  durationMs: number;
}

interface Attempt {
  id: string;
  outcome: ReadingOutcome;
  durationMs: number;
  costUsdE6: number;
  answer: ReaderAnswer | null;
  error: unknown;
}

// A reader that ignores the signal still cannot keep the employee waiting.
const givenUp = (signal: AbortSignal): Promise<never> =>
  new Promise((_, reject) =>
    signal.addEventListener("abort", () => reject(new Error("timeout")), { once: true }),
  );

const outcomeOf = (error: unknown, signal: AbortSignal): ReadingOutcome => {
  if (signal.aborted) return "timeout";
  return error instanceof ReadingFault ? error.outcome : "error";
};

const answered = async (
  { use, kind, image }: ReadingAsked<DocumentKind>,
  signal: AbortSignal,
): Promise<Pick<Attempt, "outcome" | "answer" | "error">> => {
  try {
    const answer = await Promise.race([use.reader.read(kind, image, signal), givenUp(signal)]);
    const outcome = v.is(documentSchemas[kind], answer.output) ? "read" : "unreadable";
    return { outcome, answer, error: null };
  } catch (error) {
    return { outcome: outcomeOf(error, signal), answer: null, error };
  }
};

const costOf = (
  { outcome, answer }: Pick<Attempt, "outcome" | "answer">,
  { mostUsdE6 }: ReaderInUse,
): number => (outcome === "timeout" ? mostUsdE6 : (answer?.costUsdE6 ?? 0));

const attempt = async (
  run: StartContext,
  asked: ReadingAsked<DocumentKind>,
  { signal, isAutomatic }: { signal: AbortSignal; isAutomatic: boolean },
): Promise<Attempt> => {
  const started = performance.now();
  const made = await answered(asked, signal);
  const durationMs = Math.round(performance.now() - started);
  const costUsdE6 = costOf(made, asked.use);
  const id = await recordAttempt(run, { ...asked, ...made, isAutomatic, durationMs, costUsdE6 });
  return { ...made, id, durationMs, costUsdE6 };
};

const attempts = async (run: StartContext, asked: ReadingAsked<DocumentKind>): Promise<Attempt> => {
  const signal = AbortSignal.timeout(readingTimeoutMs);
  const first = await attempt(run, asked, { signal, isAutomatic: false });
  if (first.outcome !== "saturated" || first.durationMs > againWithinMs) return first;
  await new Promise((resolve) => setTimeout(resolve, againAfterMs));
  return attempt(run, asked, { signal, isAutomatic: true });
};

const refusal = async (
  run: StartContext,
  kind: DocumentKind,
  { outcome, error }: Attempt,
): Promise<ApiError> => {
  if (outcome === "timeout") return new ApiError(504, "reading_timeout", "The photo was not read in 30 s.");
  if (outcome === "error") {
    console.error(`Reading a ${kind} failed:`, error);
    await recordFailure(run, { where: `lectura de documentos: ${kind}`, error, status: 502 });
  }
  return new ApiError(502, "reading_failed", "The photo could not be read.");
};

export const readDocument = async <K extends DocumentKind>(
  run: StartContext,
  asked: ReadingAsked<K>,
): Promise<DocumentRead<K>> => {
  const last = await attempts(run, asked);
  const { id, answer, durationMs, costUsdE6 } = last;
  const checked = v.safeParse(documentSchemas[asked.kind], answer?.output);
  const document = checked.success ? (checked.output as DocumentOf<K>) : await refusal(run, asked.kind, last);
  return { id, document, isCharged: answer !== null || costUsdE6 > 0, costUsdE6, durationMs };
};

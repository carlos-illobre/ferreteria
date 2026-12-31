// readDocument(run, asked) (ADR-0034 §2–3, §5; RF-GE-09): reads a document photo, waiting up to 30 s in all, and
// checks the answer against the document's schema. No answer in time is 504 and a failure 502, so the idempotency key is
// freed and «Reintentar» reads again. A service that says it is saturated in the first half of the wait is asked once more
// after a moment: most cuts are short and the person is waiting anyway. Every attempt is noted, that one too (RF-CF-29).
// An answer that does not match the schema was paid all the same: it comes back with its cost and no document. Only a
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
  document: DocumentOf<K> | null;
  costUsdE6: number;
  durationMs: number;
}

interface Attempt {
  id: string;
  outcome: ReadingOutcome;
  durationMs: number;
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

const attempt = async (
  run: StartContext,
  asked: ReadingAsked<DocumentKind>,
  { signal, isAutomatic }: { signal: AbortSignal; isAutomatic: boolean },
): Promise<Attempt> => {
  const started = performance.now();
  const made = await answered(asked, signal);
  const durationMs = Math.round(performance.now() - started);
  const id = await recordAttempt(run, { ...asked, ...made, isAutomatic, durationMs });
  return { ...made, id, durationMs };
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
  const { id, answer, durationMs } = last;
  if (!answer) throw await refusal(run, asked.kind, last);
  const checked = v.safeParse(documentSchemas[asked.kind], answer.output);
  const document = checked.success ? (checked.output as DocumentOf<K>) : null;
  return { id, document, costUsdE6: answer.costUsdE6, durationMs };
};

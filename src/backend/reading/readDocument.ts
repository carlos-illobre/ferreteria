// readDocument(run, kind, image) (ADR-0034 §2–3, §5; RF-GE-09): reads a document photo, waiting up to 30 s, and
// checks the answer against the document's schema. No answer in time is 504 and a failure 502, so the
// idempotency key is freed and «Reintentar» reads again. An answer that does not match the schema was paid
// all the same: it comes back with its cost and no document. The failure behind a 502 is an unexpected error of
// Anomalías (RF-AN-05); a photo not read in time is not.
import * as v from "valibot";
import { recordFailure, type FailureContext } from "@backend/app/recordFailure";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { DocumentKind } from "@shared/reading/types";
import { documentSchemas, type DocumentOf } from "./documentSchemas";
import { reader, type ReaderAnswer } from "./reader";

export const readingTimeoutMs = 30_000;

export interface DocumentRead<K extends DocumentKind> {
  document: DocumentOf<K> | null;
  costUsdE6: number;
  durationMs: number;
}

// A reader that ignores the signal still cannot keep the employee waiting.
const givenUp = (signal: AbortSignal): Promise<never> =>
  new Promise((_, reject) =>
    signal.addEventListener("abort", () => reject(new Error("timeout")), { once: true }),
  );

const answerOf = async (
  run: FailureContext,
  kind: DocumentKind,
  image: Uint8Array,
): Promise<ReaderAnswer> => {
  const signal = AbortSignal.timeout(readingTimeoutMs);
  try {
    return await Promise.race([reader.read(kind, image, signal), givenUp(signal)]);
  } catch (error) {
    if (signal.aborted) throw new ApiError(504, "reading_timeout", "The photo was not read in 30 s.");
    console.error(`Reading a ${kind} failed:`, error);
    await recordFailure(run, { where: `lectura de documentos: ${kind}`, error, status: 502 });
    throw new ApiError(502, "reading_failed", "The photo could not be read.");
  }
};

export const readDocument = async <K extends DocumentKind>(
  run: FailureContext,
  kind: K,
  image: Uint8Array,
): Promise<DocumentRead<K>> => {
  const started = performance.now();
  const answer = await answerOf(run, kind, image);
  const checked = v.safeParse(documentSchemas[kind], answer.output);
  return {
    document: checked.success ? (checked.output as DocumentOf<K>) : null,
    costUsdE6: answer.costUsdE6,
    durationMs: Math.round(performance.now() - started),
  };
};

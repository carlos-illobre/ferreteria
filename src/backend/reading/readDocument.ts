// readDocument(run, asked) (ADR-0034 §2–3, §5, §9; RF-GE-09): reads a document photo, waiting for it as readingWaits says, and
// checks the answer against the document's schema. No answer in time is 504 and a failure 502, so the idempotency key is
// freed and «Reintentar» reads again; once some of its lines were shown, the 502 says that they are not all. A service that says
// it is saturated, before writing anything, in the first half of the wait is asked once more after a moment: most cuts are
// short and the person is waiting anyway. Every attempt is noted, that one too (RF-CF-29).
// An answer that does not match the schema was paid all the same, and one that did not come to its end may have been
// (RNF-23, ADR-0034 §6): both come back with their cost and the refusal, without a document. Only a
// failure nobody expects is an error of Anomalías (RF-AN-05): the cuts of the service are told in Claves de servicios.
import * as v from "valibot";
import type { StartContext } from "@backend/app/featureModules";
import { recordFailure } from "@backend/app/recordFailure";
import { ApiError } from "@modules/request-guard/server/apiError";
import type { DocumentKind } from "@shared/reading/types";
import { attemptReading, type Attempt, type ReadingAsked } from "./attemptReading";
import { documentPreview } from "./documentPreview";
import { documentSchemas, type DocumentOf } from "./documentSchemas";
import { readingWaits } from "./readingWaits";
import { watchReading } from "./watchReading";

export const againWithinMs = readingWaits.firstPieceMs / 2;
export const againAfterMs = 2000;

export interface DocumentRead<K extends DocumentKind> {
  id: string;
  // Or why there is none.
  document: DocumentOf<K> | ApiError;
  // The provider answered, or may charge it all the same: it counts in the month.
  isCharged: boolean;
  costUsdE6: number;
  durationMs: number;
}

// Only what cost nothing: what was set aside of the month's cap is for one reading (RNF-23).
const isWorthAgain = ({ outcome, costUsdE6, durationMs }: Attempt): boolean =>
  outcome === "saturated" && costUsdE6 === 0 && durationMs <= againWithinMs;

const attempts = async (
  run: StartContext,
  asked: ReadingAsked<DocumentKind>,
  onText: (piece: string) => void,
): Promise<Attempt> => {
  const watch = watchReading(asked.live !== undefined);
  try {
    const first = await attemptReading(run, asked, { watch, onText, isAutomatic: false });
    if (!isWorthAgain(first)) return first;
    await new Promise((resolve) => setTimeout(resolve, againAfterMs));
    return await attemptReading(run, asked, { watch, onText, isAutomatic: true });
  } finally {
    watch.stop();
  }
};

const refusalOf = ({ outcome }: Attempt, told: number): ApiError => {
  if (outcome === "timeout") return new ApiError(504, "reading_timeout", "The photo was not read in time.");
  if (told > 0) return new ApiError(502, "reading_incomplete", "The reading stopped halfway.");
  return new ApiError(502, "reading_failed", "The photo could not be read.");
};

const tellFailure = async (
  run: StartContext,
  kind: DocumentKind,
  { outcome, error }: Attempt,
): Promise<void> => {
  if (outcome !== "error") return;
  console.error(`Reading a ${kind} failed:`, error);
  await recordFailure(run, { where: `lectura de documentos: ${kind}`, error, status: 502 });
};

const documentOf = async <K extends DocumentKind>(
  run: StartContext,
  kind: K,
  { last, told }: { last: Attempt; told: number },
): Promise<DocumentOf<K> | ApiError> => {
  const checked = v.safeParse(documentSchemas[kind], last.answer?.output);
  if (checked.success) return checked.output as DocumentOf<K>;
  await tellFailure(run, kind, last);
  return refusalOf(last, told);
};

export const readDocument = async <K extends DocumentKind>(
  run: StartContext,
  asked: ReadingAsked<K>,
): Promise<DocumentRead<K>> => {
  const { kind, live } = asked;
  const preview = documentPreview(kind, live);
  live?.tell({ stage: "looking" });
  const last = await attempts(run, asked as ReadingAsked<DocumentKind>, preview.onText);
  const document = await documentOf(run, kind, { last, told: await preview.told() });
  const { id, answer, durationMs, costUsdE6 } = last;
  return { id, document, isCharged: answer !== null || costUsdE6 > 0, costUsdE6, durationMs };
};

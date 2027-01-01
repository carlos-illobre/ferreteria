// RF-CF-29: the row of one attempt to read a photo; its id, which is its reading's when it was answered.
import type { StartContext } from "@backend/app/featureModules";
import { newId } from "@backend/app/newId";
import type { ReadingOutcome } from "@shared/reading/aiFigures";
import type { AiTokens } from "@shared/reading/aiPrice";
import type { DocumentKind } from "@shared/reading/types";
import type { ReaderInUse } from "./readerInUse";

export interface AttemptMade {
  use: ReaderInUse;
  kind: DocumentKind;
  photoKey: string;
  outcome: ReadingOutcome;
  isAutomatic: boolean;
  durationMs: number;
  // What it cost; without an answer in time, the most it may have.
  costUsdE6: number;
  // What the provider told; zeros, nothing.
  tokens: AiTokens;
}

export const recordAttempt = async (
  { db, clock }: Pick<StartContext, "db" | "clock">,
  { use, kind, photoKey, outcome, isAutomatic, durationMs, costUsdE6, tokens }: AttemptMade,
): Promise<string> => {
  const now = clock();
  const id = newId(now);
  await db
    .insertInto("ai_attempt")
    .values({
      ...{ id, photo_key: photoKey, provider: use.provider, model: use.model, plan: "paid", kind },
      ...{ outcome, is_automatic: isAutomatic ? 1 : 0, duration_ms: durationMs },
      ...{ input_tokens: tokens.input, output_tokens: tokens.output, cost_usd_e6: costUsdE6 },
      ...{ ended: null, created_at: now.toISOString() },
    })
    .execute();
  return id;
};

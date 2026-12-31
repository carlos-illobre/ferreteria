// RF-CF-29: the row of one attempt to read a photo; its id, which is its reading's when it was answered.
import type { StartContext } from "@backend/app/featureModules";
import { newId } from "@backend/app/newId";
import type { ReadingOutcome } from "@shared/reading/aiFigures";
import type { DocumentKind } from "@shared/reading/types";
import type { ReaderAnswer } from "./reader";
import type { ReaderInUse } from "./readerInUse";

export interface AttemptMade {
  use: ReaderInUse;
  kind: DocumentKind;
  photoKey: string;
  outcome: ReadingOutcome;
  isAutomatic: boolean;
  durationMs: number;
  // Without one, nothing was told of tokens nor cost.
  answer: ReaderAnswer | null;
}

const noTokens = { input: 0, output: 0 };

export const recordAttempt = async (
  { db, clock }: Pick<StartContext, "db" | "clock">,
  made: AttemptMade,
): Promise<string> => {
  const now = clock();
  const id = newId(now);
  const { tokens: { input, output } = noTokens, costUsdE6 } = made.answer ?? { costUsdE6: 0 };
  await db
    .insertInto("ai_attempt")
    .values({
      ...{ id, photo_key: made.photoKey, model: made.use.model, plan: made.use.plan, kind: made.kind },
      ...{ outcome: made.outcome, is_automatic: made.isAutomatic ? 1 : 0, duration_ms: made.durationMs },
      ...{ input_tokens: input, output_tokens: output, cost_usd_e6: costUsdE6 },
      ...{ ended: null, created_at: now.toISOString() },
    })
    .execute();
  return id;
};

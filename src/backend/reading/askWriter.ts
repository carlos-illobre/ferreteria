// ADR-0067 §9, RNF-23: one answer of the AI that writes the recipes, within the month's cap of AI spending: the most it may cost is set
// aside first, and what it cost is kept with the photos', also when it failed halfway.
import { businessDay } from "@backend/app/businessDay";
import type { StartContext } from "@backend/app/featureModules";
import { newId } from "@backend/app/newId";
import { mostRecipeTokens } from "@shared/reading/aiPrice";
import { secretSettings } from "@shared/secrets/secretSettings";
import type { JsonSchema } from "./documentAsks";
import { holdSpend } from "./holdSpend";
import type { ReaderAnswer } from "./reader";
import { ReadingFault } from "./readingFault";
import type { WriterInUse } from "./writerInUse";

export interface WriterAsk {
  rules: string;
  text: string;
  schema: JsonSchema;
}

// overCap: the month's spending has no room for it; noAnswer: the service did not answer, or what it said is no answer.
export type WriterAnswer = { kind: "answered"; output: unknown } | { kind: "overCap" } | { kind: "noAnswer" };

const record = async (
  { db, clock }: StartContext,
  { costUsdE6, startedAt }: { costUsdE6: number; startedAt: number },
): Promise<void> => {
  const now = clock();
  await db
    .insertInto("ai_reading")
    .values({
      ...{ id: newId(now), kind: "listRecipe", file_hash: null, bytes: 0, cost_usd_e6: costUsdE6 },
      ...{ duration_ms: Math.round(performance.now() - startedAt), is_corrected: 0 },
      ...{ created_at: now.toISOString(), day: businessDay(now) },
    })
    .execute();
};

// What a failure cost: nothing if it was refused, the most if nobody knows.
const costOf = (answer: ReaderAnswer | unknown, mostUsdE6: number): number => {
  if (answer instanceof ReadingFault) {
    if (answer.spent === null) return 0;
    return answer.spent === "unknown" ? mostUsdE6 : answer.spent.costUsdE6;
  }
  const { costUsdE6 = "unknown" } = answer as Partial<ReaderAnswer>;
  return costUsdE6 === "unknown" ? mostUsdE6 : costUsdE6;
};

const nothing = (): void => undefined;

export const askWriter = async (
  run: StartContext,
  { answer, mostUsdE6 }: WriterInUse,
  ask: WriterAsk,
): Promise<WriterAnswer> => {
  const letGo = await holdSpend(run, { mostUsdE6 });
  if (!letGo) return { kind: "overCap" };
  const startedAt = performance.now();
  const signal = AbortSignal.timeout(secretSettings.recipeMinutes.initial * 60_000);
  const full = { ...ask, photo: null, mostOutput: mostRecipeTokens.output };
  try {
    const said = await answer(full, { signal, alive: nothing, onText: nothing }).catch(
      (error: unknown) => error,
    );
    await record(run, { costUsdE6: costOf(said, mostUsdE6), startedAt });
    if (said instanceof Error) return { kind: "noAnswer" };
    const { output } = said as ReaderAnswer;
    return output === null ? { kind: "noAnswer" } : { kind: "answered", output };
  } finally {
    letGo();
  }
};

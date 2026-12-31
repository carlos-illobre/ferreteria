// ADR-0034 §1–2: the reader of the AI in use, with what each attempt is noted with; a reading goes on to its end with the
// one it began with. AI_READER=invented (the backend's tests, the end-to-end ones, or `pnpm dev:full` when asked) reads
// with the invented one, whatever is chosen.
import type { StartContext } from "@backend/app/featureModules";
import { businessDay } from "@backend/app/businessDay";
import type { AiPlan } from "@shared/reading/types";
import { aiInUse } from "./aiInUse";
import { geminiReader } from "./gemini";
import { reader, type Reader } from "./reader";

export interface ReaderInUse {
  reader: Reader;
  model: string;
  plan: AiPlan;
}

export const readerInUse = async (run: StartContext): Promise<"notChosen" | "noKey" | ReaderInUse> => {
  if (process.env["AI_READER"] === "invented") return { reader, model: "invented", plan: "paid" };
  const ai = await aiInUse(run);
  if (typeof ai === "string") return ai;
  return { reader: geminiReader({ ...ai, day: businessDay(run.clock()) }), model: ai.model, plan: ai.plan };
};

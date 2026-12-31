// ADR-0034 §1–2: the reader of the AI in use, with what each attempt is noted with; a reading goes on to its end with the
// one it began with. AI_READER=invented (the backend's tests, the end-to-end ones, or `pnpm dev:full` when asked) reads
// with the invented one, whatever is chosen.
import type { StartContext } from "@backend/app/featureModules";
import { businessDay } from "@backend/app/businessDay";
import { aiModels } from "@shared/reading/aiModels";
import type { AiPlan } from "@shared/reading/types";
import { aiInUse } from "./aiInUse";
import { aiAdapters } from "./aiAdapters";
import { reader, type Reader } from "./reader";

export interface ReaderInUse {
  reader: Reader;
  provider: string;
  model: string;
  plan: AiPlan;
}

const invented: ReaderInUse = { reader, provider: "invented", model: "invented", plan: "paid" };

export const readerInUse = async (run: StartContext): Promise<"notChosen" | "noKey" | ReaderInUse> => {
  if (process.env["AI_READER"] === "invented") return invented;
  const ai = await aiInUse(run);
  if (typeof ai === "string") return ai;
  const { model, plan } = ai;
  const { provider } = aiModels[model];
  const today = businessDay(run.clock());
  return { reader: aiAdapters[provider].reader({ ...ai, today }), provider, model, plan };
};

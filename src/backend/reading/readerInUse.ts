// ADR-0034 §1–2: the reader of the AI in use, with what each attempt is noted with; a reading goes on to its end with the
// one it began with. AI_READER=invented (the backend's tests, the end-to-end ones, or `pnpm dev:full` when asked) reads
// with the invented one, whatever is chosen.
import type { StartContext } from "@backend/app/featureModules";
import { businessDay } from "@backend/app/businessDay";
import { aiModels } from "@shared/reading/aiModels";
import { aiCostUsdE6, mostTokens } from "@shared/reading/aiPrice";
import { aiInUse } from "./aiInUse";
import { aiAdapters } from "./aiAdapters";
import { photoAsk } from "./photoAsk";
import { reader, type Reader } from "./reader";

export interface ReaderInUse {
  reader: Reader;
  provider: string;
  model: string;
  // The most a reading may cost, in millionths of a US dollar (RNF-23).
  mostUsdE6: number;
}

const invented: ReaderInUse = {
  ...{ reader, provider: "invented", model: "invented" },
  mostUsdE6: 1000,
};

export const readerInUse = async (run: StartContext): Promise<"notChosen" | "noKey" | ReaderInUse> => {
  if (process.env["AI_READER"] === "invented") return invented;
  const ai = await aiInUse(run);
  if (typeof ai === "string") return ai;
  const { model } = ai;
  const { provider } = aiModels[model];
  const today = businessDay(run.clock());
  const mostUsdE6 = aiCostUsdE6({ model, today }, mostTokens);
  const answer = aiAdapters[provider].answering({ ...ai, thinking: aiModels[model].thinking, today });
  const photoReader: Reader = {
    read: (kind, image, follow) => answer(photoAsk(kind, image, today), follow),
  };
  return { reader: photoReader, provider, model, mostUsdE6 };
};

// ADR-0034 §9: a provider's streamed answer, followed to its end: every piece of text is told as it comes, and the whole is what
// counts. What each event means is its adapter's (hear), which also throws when the provider says it failed. Cut before its
// end it is a failure that may be charged (RNF-23): with what the provider had counted or, without it, unknown. Nothing it
// said goes in the failure.
import { aiCostUsdE6, type AiTokens } from "@shared/reading/aiPrice";
import type { AiModelId } from "@shared/reading/aiModels";
import { jsonOf } from "./aiAdapter";
import type { ReaderAnswer, ReadingFollow } from "./reader";
import { ReadingFault, type Spent } from "./readingFault";
import { sseData } from "./sseData";

// What an event adds to what was said.
export interface Heard {
  text?: string;
  tokens?: AiTokens;
  // The provider said it finished: whole, or for another reason (refused, too long), which is no document.
  end?: "whole" | "short";
  // Nothing else of use comes.
  isOver?: boolean;
}

export interface FollowedAnswer {
  provider: string;
  use: { model: AiModelId; today: string };
  response: Response;
  hear: (event: unknown) => Heard;
  follow: ReadingFollow;
}

const add = (said: Heard, { text, ...rest }: Heard, { onText }: ReadingFollow): void => {
  Object.assign(said, rest);
  if (!text) return;
  said.text = `${said.text ?? ""}${text}`;
  onText(text);
};

const listen = async ({ response, hear, follow }: FollowedAnswer, said: Heard): Promise<void> => {
  // A 200 always has one.
  const body = response.body as ReadableStream<Uint8Array>;
  for await (const data of sseData(body, follow.alive)) {
    add(said, hear(jsonOf(data)), follow);
    if (said.isOver) return;
  }
};

// A count of nothing is no count: the photo alone is some tokens.
const spentOf = ({ tokens }: Heard, use: FollowedAnswer["use"]): Spent | null =>
  tokens && tokens.input + tokens.output > 0 ? { tokens, costUsdE6: aiCostUsdE6(use, tokens) } : null;

// Told by the provider before any text, it is a refusal like any other; its connection may be cut all the same.
const faultOf = (error: unknown, said: Heard, { provider, use }: FollowedAnswer): ReadingFault => {
  const spent = spentOf(said, use) ?? "unknown";
  if (error instanceof ReadingFault)
    return new ReadingFault(error.outcome, error.message, said.text ? spent : null);
  return new ReadingFault("cut", `${provider}'s answer was cut.`, spent);
};

export const followAnswer = async (answer: FollowedAnswer): Promise<ReaderAnswer> => {
  const said: Heard = {};
  const error: unknown = await listen(answer, said).catch((reason: unknown) => reason);
  // Cut once it had finished, nothing is missing.
  if (!said.end) throw faultOf(error, said, answer);
  const output = said.end === "whole" ? jsonOf(said.text ?? "") : null;
  return { output, ...(spentOf(said, answer.use) ?? { costUsdE6: "unknown" as const }) };
};

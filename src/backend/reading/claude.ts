// Anthropic's adapter (ADR-0034 §2): the Messages API with a structured answer
// (https://platform.claude.com/docs/en/build-with-claude/structured-outputs, /vision, /api/errors). The key goes only in its
// header.
import * as v from "valibot";
import type { ReadingFailure } from "@shared/reading/aiFigures";
import { aiModels } from "@shared/reading/aiModels";
import { aiCostUsdE6 } from "@shared/reading/aiPrice";
import type { SecretRefusal } from "@shared/secrets/types";
import {
  askProvider,
  jsonOf,
  maxOutputTokens,
  testKeyWith,
  type AiAccess,
  type AiAdapter,
  type AiAsk,
} from "./aiAdapter";
import { photoAsk } from "./photoAsk";
import { ReadingFault } from "./readingFault";

const photoBlock = (data: string) => ({
  type: "image",
  source: { type: "base64", media_type: "image/webp", data },
});

const bodyOf = (model: AiAccess["model"], { rules, photo, text, schema }: AiAsk): string =>
  JSON.stringify({
    model,
    max_tokens: maxOutputTokens,
    system: rules,
    // The photo before the text: it reads it better so.
    messages: [{ role: "user", content: [...(photo ? [photoBlock(photo)] : []), { type: "text", text }] }],
    output_config: { effort: aiModels[model].thinking, format: { type: "json_schema", schema } },
  });

const askClaude = ({ key, model }: AiAccess, ask: AiAsk, signal: AbortSignal): Promise<Response> => {
  const version = { "anthropic-version": "2026-10-21", "Content-Type": "application/json" };
  const headers = { "x-api-key": key, ...version };
  const url = "https://api.anthropic.com/v1/messages";
  return askProvider("Anthropic", url, { headers, body: bodyOf(model, ask), signal });
};

const count = v.optional(v.number(), 0);
const answerSchema = v.object({
  stop_reason: v.optional(v.nullable(v.string())),
  // What it thought comes in blocks of its own, without text.
  content: v.optional(v.array(v.object({ text: v.optional(v.string(), "") })), []),
  usage: v.optional(v.object({ input_tokens: count, output_tokens: count }), {}),
});

type Answer = v.InferOutput<typeof answerSchema>;

// Refused, cut, or not the schema's («schema_enforcement_failed»): no document.
const outputOf = ({ stop_reason, content }: Answer): unknown =>
  stop_reason === "end_turn" ? jsonOf(content.map(({ text }) => text).join("")) : null;

const answerOf = async (response: Response): Promise<Answer> => {
  const body = v.safeParse(answerSchema, jsonOf(await response.text()));
  return body.success ? body.output : v.parse(answerSchema, {});
};

// 529: overloaded. A 429 is of the account: its limits or its monthly cap.
const outcomes: Record<number, ReadingFailure> = { 429: "planLimit", 503: "saturated", 529: "saturated" };

const faultOf = ({ status }: Response): ReadingFault =>
  new ReadingFault(outcomes[status] ?? "error", `Anthropic answered ${status}.`);

const refusals: Record<number, SecretRefusal> = { 401: "rejected", 404: "noModel", 429: "limited" };

const refusalOf = ({ status }: Response): SecretRefusal => refusals[status] ?? "noAccess";

export const claude: AiAdapter = {
  reader: (use) => ({
    read: async (kind, image, signal) => {
      const response = await askClaude(use, photoAsk(kind, image, use.today), signal);
      if (!response.ok) throw faultOf(response);
      const answer = await answerOf(response);
      const tokens = { input: answer.usage.input_tokens, output: answer.usage.output_tokens };
      return { output: outputOf(answer), tokens, costUsdE6: aiCostUsdE6(use, tokens) };
    },
  }),
  testKey: (access) => testKeyWith((ask, signal) => askClaude(access, ask, signal), refusalOf),
};

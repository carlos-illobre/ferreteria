// Google's adapter (ADR-0034 §2): generateContent with a structured answer
// (https://aistudio.google.com/docs/structured-output?generate-content=true). Not the Interactions API, which keeps what is
// sent unless told not to. The key goes only in its header.
import * as v from "valibot";
import { aiModels } from "@shared/reading/aiModels";
import { aiCostUsdE6, type AiTokens } from "@shared/reading/aiPrice";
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
import { geminiCodes, geminiFault } from "./geminiFault";
import { photoAsk } from "./photoAsk";

const bodyOf = (model: AiAccess["model"], { rules, photo, text, schema }: AiAsk): string =>
  JSON.stringify({
    systemInstruction: { parts: [{ text: rules }] },
    contents: [
      {
        role: "user",
        parts: [...(photo ? [{ inlineData: { mimeType: "image/webp", data: photo } }] : []), { text }],
      },
    ],
    generationConfig: {
      maxOutputTokens,
      thinkingConfig: { thinkingLevel: aiModels[model].thinking },
      responseFormat: { text: { mimeType: "APPLICATION_JSON", schema } },
    },
  });

const askGemini = ({ key, model }: AiAccess, ask: AiAsk, signal: AbortSignal): Promise<Response> => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
  const headers = { "x-goog-api-key": key, "Content-Type": "application/json" };
  return askProvider("Google", url, { headers, body: bodyOf(model, ask), signal });
};

const count = v.optional(v.number(), 0);
const part = v.object({ text: v.optional(v.string(), ""), thought: v.optional(v.boolean()) });
const candidate = v.object({
  finishReason: v.optional(v.string()),
  content: v.optional(v.object({ parts: v.optional(v.array(part), []) }), {}),
});
const answerSchema = v.object({
  candidates: v.optional(v.array(candidate), []),
  usageMetadata: v.optional(
    v.object({ promptTokenCount: count, candidatesTokenCount: count, thoughtsTokenCount: count }),
    {},
  ),
});

type Answer = v.InferOutput<typeof answerSchema>;

// Blocked content, an answer cut or one that is no JSON: no document.
const outputOf = ({ candidates: [first] }: Answer): unknown => {
  if (first?.finishReason !== "STOP") return null;
  const said = first.content.parts.filter(({ thought }) => !thought);
  return jsonOf(said.map(({ text }) => text).join(""));
};

const tokensOf = ({ usageMetadata: used }: Answer): AiTokens => ({
  input: used.promptTokenCount,
  output: used.candidatesTokenCount + used.thoughtsTokenCount,
});

const answerOf = async (response: Response): Promise<Answer> => {
  const body = v.safeParse(answerSchema, jsonOf(await response.text()));
  return body.success ? body.output : v.parse(answerSchema, {});
};

// https://aistudio.google.com/docs/api-key: a key just made may be answered 401 for about a minute, so it is not called
// wrong; a 429 takes the key but does not let the model be tried.
const refusals: Record<number, SecretRefusal> = { 401: "notYet", 404: "noModel", 429: "limited" };

const refusalOf = async (response: Response): Promise<SecretRefusal> =>
  refusals[response.status] ??
  ((await geminiCodes(response)).includes("API_KEY_INVALID") ? "rejected" : "noAccess");

export const gemini: AiAdapter = {
  reader: (use) => ({
    read: async (kind, image, signal) => {
      const response = await askGemini(use, photoAsk(kind, image, use.today), signal);
      if (!response.ok) throw await geminiFault(response);
      const answer = await answerOf(response);
      const tokens = tokensOf(answer);
      return { output: outputOf(answer), tokens, costUsdE6: aiCostUsdE6(use, tokens) };
    },
  }),
  testKey: (access) => testKeyWith((ask, signal) => askGemini(access, ask, signal), refusalOf),
};

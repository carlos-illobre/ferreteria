// Google's adapter (ADR-0034 §2), with fetch and no SDK: generateContent with a structured answer
// (https://aistudio.google.com/docs/structured-output?generate-content=true). Not the Interactions API, which keeps what is
// sent unless told not to. The key goes only in its header, and no failure carries it: they are ReadingFault, in this
// file's words.
import * as v from "valibot";
import { aiModels, type AiModelId } from "@shared/reading/aiModels";
import { aiCostUsdE6, type AiTokens } from "@shared/reading/aiPrice";
import type { AiPlan } from "@shared/reading/types";
import { documentAsks, readingRules, type JsonSchema } from "./documentAsks";
import { geminiFault } from "./geminiFault";
import type { Reader } from "./reader";
import { ReadingFault } from "./readingFault";

export interface GeminiAccess {
  key: string;
  model: AiModelId;
}

type Part = { text: string } | { inlineData: { mimeType: "image/webp"; data: string } };

export interface GeminiAsk {
  rules: string;
  parts: Part[];
  schema: JsonSchema;
}

// A long notebook page is some thousands; past them the answer comes cut, which is no document.
const maxOutputTokens = 8192;

const bodyOf = (model: AiModelId, { rules, parts, schema }: GeminiAsk): string =>
  JSON.stringify({
    systemInstruction: { parts: [{ text: rules }] },
    contents: [{ role: "user", parts }],
    generationConfig: {
      maxOutputTokens,
      thinkingConfig: { thinkingLevel: aiModels[model].thinking },
      responseFormat: { text: { mimeType: "APPLICATION_JSON", schema } },
    },
  });

// Any answer comes back as it is, also a refusal; without one it rejects with its own words (an invalid header is quoted
// in the original's).
export const askGemini = async (
  { key, model }: GeminiAccess,
  ask: GeminiAsk,
  signal: AbortSignal,
): Promise<Response> => {
  const asked = async (): Promise<Response> =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: bodyOf(model, ask),
      redirect: "error",
      signal,
    });
  return asked().catch(() => {
    throw new ReadingFault("error", "Google could not be asked.");
  });
};

const count = v.optional(v.number(), 0);
const answerSchema = v.object({
  candidates: v.optional(
    v.array(
      v.object({
        finishReason: v.optional(v.string()),
        content: v.optional(
          v.object({
            parts: v.optional(
              v.array(v.object({ text: v.optional(v.string(), ""), thought: v.optional(v.boolean()) })),
              [],
            ),
          }),
        ),
      }),
    ),
    [],
  ),
  usageMetadata: v.optional(
    v.object({ promptTokenCount: count, candidatesTokenCount: count, thoughtsTokenCount: count }),
    {},
  ),
});

type Answer = v.InferOutput<typeof answerSchema>;

const jsonOf = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

// Blocked content, an answer cut or one that is no JSON: no document.
const outputOf = ({ candidates: [first] }: Answer): unknown => {
  if (first?.finishReason !== "STOP") return null;
  const parts = first.content?.parts ?? [];
  return jsonOf(
    parts
      .filter(({ thought }) => !thought)
      .map(({ text }) => text)
      .join(""),
  );
};

const tokensOf = ({ usageMetadata: used }: Answer): AiTokens => ({
  input: used.promptTokenCount,
  output: used.candidatesTokenCount + used.thoughtsTokenCount,
});

const nothing: Answer = v.parse(answerSchema, {});

const answerOf = async (response: Response): Promise<{ output: unknown; tokens: AiTokens }> => {
  const body = v.safeParse(answerSchema, jsonOf(await response.text()));
  const answer = body.success ? body.output : nothing;
  return { output: outputOf(answer), tokens: tokensOf(answer) };
};

export const geminiReader = (use: GeminiAccess & { plan: AiPlan; day: string }): Reader => ({
  read: async (kind, image, signal) => {
    const { is, schema } = documentAsks[kind];
    const photo: Part = {
      inlineData: { mimeType: "image/webp", data: Buffer.from(image).toString("base64") },
    };
    const ask = { rules: readingRules(use.day), parts: [photo, { text: is }], schema };
    const response = await askGemini(use, ask, signal);
    if (!response.ok) throw await geminiFault(response);
    const answer = await answerOf(response);
    return { ...answer, costUsdE6: aiCostUsdE6(use, answer.tokens) };
  },
});

// Google's adapter (ADR-0034 §2): generateContent with a structured answer, and for a photo streamGenerateContent, the same as it
// is written
// (https://aistudio.google.com/docs/structured-output?generate-content=true). Not the Interactions API, which keeps what is
// sent unless told not to. The key goes only in its header.
import { aiModels } from "@shared/reading/aiModels";
import type { SecretRefusal } from "@shared/secrets/types";
import {
  askProvider,
  maxOutputTokens,
  testKeyWith,
  type AiAccess,
  type AiAdapter,
  type AiAsk,
} from "./aiAdapter";
import { followAnswer } from "./followAnswer";
import { geminiEar } from "./geminiEar";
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

const askGemini = (
  { key, model }: AiAccess,
  ask: AiAsk & { isStreamed?: boolean },
  signal: AbortSignal,
): Promise<Response> => {
  const method = ask.isStreamed ? "streamGenerateContent?alt=sse" : "generateContent";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:${method}`;
  const headers = { "x-goog-api-key": key, "Content-Type": "application/json" };
  return askProvider("Google", url, { headers, body: bodyOf(model, ask), signal });
};

// Not always JSON.
const bodyOfRefusal = (response: Response): Promise<unknown> => response.json().catch(() => null);

// https://aistudio.google.com/docs/api-key: a key just made may be answered 401 for about a minute, so it is not called
// wrong; a 429 takes the key but does not let the model be tried.
const refusals: Record<number, SecretRefusal> = { 401: "notYet", 404: "noModel", 429: "limited" };

const refusalOf = async (response: Response): Promise<SecretRefusal> =>
  refusals[response.status] ??
  (geminiCodes(await bodyOfRefusal(response)).includes("API_KEY_INVALID") ? "rejected" : "noAccess");

export const gemini: AiAdapter = {
  reader: (use) => ({
    read: async (kind, image, follow) => {
      const ask = { ...photoAsk(kind, image, use.today), isStreamed: true };
      const response = await askGemini(use, ask, follow.signal);
      if (!response.ok) throw geminiFault(response.status, await bodyOfRefusal(response));
      return followAnswer({ provider: "Google", use, response, hear: geminiEar(), follow });
    },
  }),
  testKey: (access) => testKeyWith((ask, signal) => askGemini(access, ask, signal), refusalOf),
};

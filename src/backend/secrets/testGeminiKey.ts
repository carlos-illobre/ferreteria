// ADR-0049 §3.5, ADR-0034 §1: before keeping Google's key, or another model with it, one minimal generation with that model,
// asked the same way as a photo: a few tokens, and nothing of the shop. What Google says of a key it does not take
// (https://aistudio.google.com/docs/api-errors, /docs/api-key): one just made may be answered 401 for about a minute, so
// it is not called wrong; a 429 takes the key but does not let the model be tried.
import { askGemini, type GeminiAccess, type GeminiAsk } from "@backend/reading/gemini";
import { geminiCodes } from "@backend/reading/geminiFault";
import { secretSettings } from "@shared/secrets/secretSettings";
import type { SecretRefusal } from "@shared/secrets/types";

const seconds = secretSettings.secretTestSeconds.initial;

const hello: GeminiAsk = {
  rules: "Contestá solo lo que pide el esquema.",
  parts: [{ text: "Contestá «sí»." }],
  schema: { type: "object", properties: { ok: { type: "string" } }, required: ["ok"] },
};

const refusals: Record<number, SecretRefusal> = {
  401: "notYet",
  404: "noModel",
  429: "limited",
};

const refusalOf = async (response: Response): Promise<SecretRefusal> => {
  if (response.status >= 500) return "unreachable";
  const known = refusals[response.status];
  if (known) return known;
  return (await geminiCodes(response)).includes("API_KEY_INVALID") ? "rejected" : "noAccess";
};

export const testGeminiKey = async (access: GeminiAccess): Promise<SecretRefusal | null> => {
  try {
    const response = await askGemini(access, hello, AbortSignal.timeout(seconds * 1000));
    return response.ok ? null : await refusalOf(response);
  } catch {
    return "unreachable";
  }
};

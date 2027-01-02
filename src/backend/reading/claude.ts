// Anthropic's adapter (ADR-0034 §2): the Messages API with a structured answer
// (https://platform.claude.com/docs/en/build-with-claude/structured-outputs, /streaming, /vision, /api/errors), a photo's as it is
// written. The key goes only in its
// header.
import type { ReadingFailure } from "@shared/reading/aiFigures";
import type { SecretRefusal } from "@shared/secrets/types";
import {
  askProvider,
  maxOutputTokens,
  testKeyWith,
  type AiAccess,
  type AiAdapter,
  type AiAsk,
} from "./aiAdapter";
import { claudeEar } from "./claudeEar";
import { followAnswer } from "./followAnswer";
import { ReadingFault } from "./readingFault";

const photoBlock = (data: string) => ({
  type: "image",
  source: { type: "base64", media_type: "image/webp", data },
});

const bodyOf = (
  { model, thinking }: AiAccess,
  { rules, photo, text, schema, isStreamed, mostOutput = maxOutputTokens }: AiAsk & { isStreamed?: boolean },
): string =>
  JSON.stringify({
    model,
    max_tokens: mostOutput,
    stream: isStreamed,
    system: rules,
    // The photo before the text: it reads it better so.
    messages: [{ role: "user", content: [...(photo ? [photoBlock(photo)] : []), { type: "text", text }] }],
    output_config: { effort: thinking, format: { type: "json_schema", schema } },
  });

const askClaude = (
  access: AiAccess,
  ask: AiAsk & { isStreamed?: boolean },
  signal: AbortSignal,
): Promise<Response> => {
  const version = { "anthropic-version": "2026-10-21", "Content-Type": "application/json" };
  const headers = { "x-api-key": access.key, ...version };
  const url = "https://api.anthropic.com/v1/messages";
  return askProvider("Anthropic", url, { headers, body: bodyOf(access, ask), signal });
};

// 529: overloaded. A 429 is of the account: its limits or its monthly cap.
const outcomes: Record<number, ReadingFailure> = { 429: "planLimit", 503: "saturated", 529: "saturated" };

const faultOf = ({ status }: Response): ReadingFault =>
  new ReadingFault(outcomes[status] ?? "error", `Anthropic answered ${status}.`);

const refusals: Record<number, SecretRefusal> = { 401: "rejected", 404: "noModel", 429: "limited" };

const refusalOf = ({ status }: Response): SecretRefusal => refusals[status] ?? "noAccess";

export const claude: AiAdapter = {
  answering: (use) => async (ask, follow) => {
    const response = await askClaude(use, { ...ask, isStreamed: true }, follow.signal);
    if (!response.ok) throw faultOf(response);
    return followAnswer({ provider: "Anthropic", use, response, hear: claudeEar(), follow });
  },
  testKey: (access) => testKeyWith((ask, signal) => askClaude(access, ask, signal), refusalOf),
};

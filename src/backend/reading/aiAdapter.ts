// ADR-0034 §2: what each provider's adapter has: its reader of photos and the test of its key, both with fetch and no SDK, asking
// the same of any (documentAsks.ts); and what they share: asking without ever letting the key out, and reading JSON.
import type { AiModel } from "@shared/reading/aiModels";
import { mostTokens, type AnyModelId } from "@shared/reading/aiPrice";
import { secretSettings } from "@shared/secrets/secretSettings";
import type { SecretRefusal } from "@shared/secrets/types";
import { documentAsks, type JsonSchema } from "./documentAsks";
import type { ReaderAnswer, ReadingFollow } from "./reader";
import { ReadingFault } from "./readingFault";

export interface AiAccess {
  key: string;
  model: AnyModelId;
  // How much it thinks first.
  thinking: AiModel["thinking"];
}

export interface AiAsk {
  rules: string;
  // The most it may write; absent, a photo's.
  mostOutput?: number;
  // The photo, WebP in base64; without one, only the text goes (the test of a key).
  photo: string | null;
  text: string;
  schema: JsonSchema;
}

// Any ask, answered as it is written: a photo's or, for the lists' recipes, only text.
export type Answering = (ask: AiAsk, follow: ReadingFollow) => Promise<ReaderAnswer>;

export interface AiAdapter {
  answering: (use: AiAccess & { today: string }) => Answering;
  testKey: (access: AiAccess) => Promise<SecretRefusal | null>;
}

export const maxOutputTokens = mostTokens.output;

// Any answer comes back as it is, also a refusal; without one it rejects in our own words (the original's may quote an
// invalid header, with the key in it).
export const askProvider = async (name: string, url: string, init: RequestInit): Promise<Response> => {
  const asked = async (): Promise<Response> => fetch(url, { method: "POST", redirect: "error", ...init });
  return asked().catch(() => {
    throw new ReadingFault("error", `${name} could not be asked.`);
  });
};

export const jsonOf = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
};

// ADR-0049 §3.5: the smallest generation, asked as a notebook page and with its schema, so what the provider would refuse of a
// photo it refuses here; nothing of the shop goes.
const hello: AiAsk = {
  rules: "Contestá solo lo que pide el esquema.",
  photo: null,
  text: "No hay ninguna foto: contestá day null y lines vacío.",
  schema: documentAsks.notebook.schema,
};

export const testKeyWith = async (
  ask: (hello: AiAsk, signal: AbortSignal) => Promise<Response>,
  refusalOf: (response: Response) => Promise<SecretRefusal> | SecretRefusal,
): Promise<SecretRefusal | null> => {
  try {
    const signal = AbortSignal.timeout(secretSettings.secretTestSeconds.initial * 1000);
    const response = await ask(hello, signal);
    if (response.ok) return null;
    // Only its status: enough for whoever looks into it.
    console.error(`The test of an AI key was refused: ${response.status}.`);
    return response.status >= 500 ? "unreachable" : await refusalOf(response);
  } catch {
    return "unreachable";
  }
};

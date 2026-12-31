// ADR-0034 §1: the models that may read the photos, chosen in Claves de servicios. Each with the secret its provider's
// key is (SecretId), its name and its paid prices, in US dollars per million tokens, from the day each applies, as the
// provider's page says them (Google: https://aistudio.google.com/docs/pricing, seen on 2026-12-31). A new model is one
// entry; one of another provider, also its secret and its adapter in backend/reading/.
import type { SecretId } from "../secrets/secretCatalog";

export interface AiPrice {
  // The business day it applies from.
  since: string;
  input: number;
  // The model's thinking is charged as output.
  output: number;
}

export interface AiModel {
  key: SecretId;
  name: string;
  // Oldest first.
  prices: readonly [AiPrice, ...AiPrice[]];
  // The least the provider lets it think: reading a photo needs no more.
  thinking: "minimal" | "low";
}

export const aiModels = {
  "gemini-3.5-flash-lite": {
    key: "geminiKey",
    name: "Gemini 3.5 Flash-Lite",
    prices: [{ since: "2026-07-01", input: 0.3, output: 2.5 }],
    thinking: "minimal",
  },
  "gemini-3.8-flash": {
    key: "geminiKey",
    name: "Gemini 3.8 Flash",
    prices: [
      { since: "2026-07-01", input: 0.75, output: 3.75 },
      { since: "2027-01-01", input: 1.5, output: 7.5 },
    ],
    thinking: "low",
  },
} as const satisfies Record<string, AiModel>;

export type AiModelId = keyof typeof aiModels;

export const aiModelIds = Object.keys(aiModels) as AiModelId[];

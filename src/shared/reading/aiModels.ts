// ADR-0034 §1: the models that may read the photos, chosen in Claves de servicios: each with its provider, its name and its
// paid prices, in US dollars per million tokens, from the day each applies, as the provider's page says them, seen on
// 2026-12-31 (https://aistudio.google.com/docs/pricing, https://platform.claude.com/docs/en/about-claude/pricing). A new
// model is one entry.
import { aiProviders, type AiProvider, type AiProviderId } from "./aiProviders";

export interface AiPrice {
  // The business day it applies from.
  since: string;
  input: number;
  // The model's thinking is charged as output.
  output: number;
}

export interface AiModel {
  provider: AiProviderId;
  name: string;
  // Oldest first.
  prices: readonly [AiPrice, ...AiPrice[]];
  // How much it thinks first, in its provider's words: little of a photo, for somebody waits.
  thinking: "minimal" | "low" | "medium" | "high";
}

export const aiModels = {
  "gemini-3.5-flash-lite": {
    provider: "google",
    name: "Gemini 3.5 Flash-Lite",
    prices: [{ since: "2026-07-01", input: 0.3, output: 2.5 }],
    thinking: "minimal",
  },
  "gemini-3.8-flash": {
    provider: "google",
    name: "Gemini 3.8 Flash",
    prices: [
      { since: "2026-07-01", input: 0.75, output: 3.75 },
      { since: "2027-01-01", input: 1.5, output: 7.5 },
    ],
    thinking: "low",
  },
  "claude-haiku-5-5": {
    provider: "anthropic",
    name: "Claude Haiku 5.5",
    // For what is sent up to 100,000 tokens: a photo is some thousands.
    prices: [{ since: "2026-07-01", input: 0.1, output: 0.5 }],
    thinking: "medium",
  },
  "claude-sonnet-5-6": {
    provider: "anthropic",
    name: "Claude Sonnet 5.6",
    prices: [{ since: "2026-07-01", input: 2, output: 10 }],
    thinking: "low",
  },
} as const satisfies Record<string, AiModel>;

export type AiModelId = keyof typeof aiModels;

export const aiModelIds = Object.keys(aiModels) as AiModelId[];

export const aiProviderOf = (model: AiModelId): AiProvider => aiProviders[aiModels[model].provider];

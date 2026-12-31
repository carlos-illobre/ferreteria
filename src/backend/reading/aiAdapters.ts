// ADR-0034 §2: the adapter of each provider of aiProviders.
import type { AiProviderId } from "@shared/reading/aiProviders";
import type { AiAdapter } from "./aiAdapter";
import { claude } from "./claude";
import { gemini } from "./gemini";

export const aiAdapters: Record<AiProviderId, AiAdapter> = { google: gemini, anthropic: claude };

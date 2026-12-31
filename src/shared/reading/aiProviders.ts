// ADR-0034 §1 and §7: who may read the photos: each provider with its key (one each, kept side by side) and what it does with
// what it is sent, by the kind of account: for the screen that chooses it and for Privacidad.
// Google: https://aistudio.google.com/docs/terms. Anthropic: https://privacy.claude.com/en/articles/7996866 and 7996868.
// All seen on 2026-12-31. A new one is an entry here, its key in secretCatalog and its adapter in backend/reading/.
import type { SecretId } from "../secrets/secretCatalog";

export interface AiProvider {
  name: string;
  key: SecretId;
  // null: it has no free account.
  free: { does: string; asks: string } | null;
  paid: string;
}

export const aiProviders = {
  google: {
    name: "Google",
    key: "photoGeminiKey",
    free: {
      does: "puede usarlas para mejorar sus productos, y puede haber personas que las vean",
      asks: "pide no mandarle datos personales con esa cuenta",
    },
    paid: "no las usa para mejorar sus productos, y las guarda un tiempo limitado para controlar que no se haga un mal uso",
  },
  anthropic: {
    name: "Anthropic",
    key: "photoClaudeKey",
    free: null,
    paid: "no las usa para entrenar sus modelos, y las borra dentro de los 30 días, salvo que tenga que guardarlas más por un mal uso o por la ley",
  },
} as const satisfies Record<string, AiProvider>;

export type AiProviderId = keyof typeof aiProviders;

export const aiProviderIds = Object.keys(aiProviders) as AiProviderId[];

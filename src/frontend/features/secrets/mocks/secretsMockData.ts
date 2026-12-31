// Invented secrets for the mock backend of the secrets screen (P-23, ADR-0046): one scenario per state of the
// screen, taken from /secrets?secrets=<scenario>. Never a real value: the screen never gets one.
import { aiProviderOf } from "@shared/reading/aiModels";
import { secretCatalog } from "@shared/secrets/secretCatalog";
import type { AiChosen, SecretExpiry, SecretShown, SecretsData } from "@shared/secrets/types";
import { aiFiguresMock } from "./aiFiguresMock";

// ADR-0049 §3.4: yesterday someone replaced the GitHub key; everyone with the permission sees it.
const notices: SecretsData["notices"] = [
  {
    id: "secret-notice-1",
    place: "secrets",
    text: "Usuario de prueba reemplazó la clave de GitHub de los pedidos de lectores.",
    when: "Ayer, 18:40",
  },
];

const name = "la clave de GitHub de los pedidos de lectores";

// ADR-0034 §1: no key of an AI yet.
const noAi: SecretShown[] = [
  { id: "photoGeminiKey", name: secretCatalog.photoGeminiKey.name, state: "missing" },
  { id: "photoClaudeKey", name: secretCatalog.photoClaudeKey.name, state: "missing" },
];

// The GitHub key loaded, and the AI in one of its states.
const withAi = (ai: AiChosen, isLoaded = true): SecretsData => ({
  secrets: [
    { id: "githubIssuesToken", name, state: "loaded", loadedAt: "2026-12-10T15:00:00.000Z" },
    ...noAi.map((one): SecretShown =>
      isLoaded && one.id === aiProviderOf(ai.model).key
        ? { ...one, state: "loaded", loadedAt: "2026-12-11T15:00:00.000Z" }
        : one,
    ),
  ],
  issuesRepo: "usuario-de-prueba/pedidos",
  ai,
  notices: [],
});

const withExpiry = (expiry: SecretExpiry): SecretsData => ({
  secrets: [
    { id: "githubIssuesToken", name, state: "loaded", loadedAt: "2026-12-10T15:00:00.000Z", expiry },
    ...noAi,
  ],
  ai: null,
  issuesRepo: "usuario-de-prueba/pedidos",
  notices: [],
});

export const secretsMockData = {
  default: (): SecretsData => ({
    secrets: [
      { id: "githubIssuesToken", name, state: "loaded", loadedAt: "2026-12-10T15:00:00.000Z" },
      ...noAi,
    ],
    ai: null,
    issuesRepo: "usuario-de-prueba/pedidos",
    notices,
  }),
  // ADR-0049 §3.6: an install that still has it in the server's configuration.
  server: (): SecretsData => ({
    secrets: [{ id: "githubIssuesToken", name, state: "server" }, ...noAi],
    ai: null,
    issuesRepo: "usuario-de-prueba/pedidos",
    notices: [],
  }),
  // RF-CF-16: the project is loaded, the key not yet.
  missing: (): SecretsData => ({
    secrets: [{ id: "githubIssuesToken", name, state: "missing" }, ...noAi],
    ai: null,
    issuesRepo: "usuario-de-prueba/pedidos",
    notices: [],
  }),
  // RF-LP-02: nothing loaded and no project for the requests yet.
  empty: (): SecretsData => ({
    secrets: [{ id: "githubIssuesToken", name, state: "missing" }, ...noAi],
    ai: null,
    issuesRepo: null,
    notices: [],
  }),
  // RF-CF-27: it expires in a year; within the month; it did.
  year: (): SecretsData => withExpiry({ at: "2027-12-29T15:00:00.000Z", stage: "far" }),
  expiring: (): SecretsData => withExpiry({ at: "2027-01-08T15:00:00.000Z", stage: "soon" }),
  expired: (): SecretsData => withExpiry({ at: "2026-12-14T15:00:00.000Z", stage: "past" }),
  // ADR-0034 §1, RF-CF-29: the model chosen without its key; in use with a free account, and how it has been going; with a
  // paid one and few attempts.
  aiNoKey: (): SecretsData => withAi({ model: "gemini-3.5-flash-lite", plan: "free", figures: null }, false),
  aiFree: (): SecretsData =>
    withAi({ model: "gemini-3.5-flash-lite", plan: "free", figures: aiFiguresMock.many }),
  aiPaid: (): SecretsData => withAi({ model: "claude-haiku-5-5", plan: "paid", figures: aiFiguresMock.few }),
} satisfies Record<string, () => SecretsData>;

export type SecretsScenario = keyof typeof secretsMockData;

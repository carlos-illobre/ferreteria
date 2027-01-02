// Invented secrets for the mock backend of the secrets screen (P-23, ADR-0046): one scenario per state of the
// screen, taken from /secrets?secrets=<scenario>. Never a real value: the screen never gets one.
import { secretCatalog, type SecretId } from "@shared/secrets/secretCatalog";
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
  { id: "recipeClaudeKey", name: secretCatalog.recipeClaudeKey.name, state: "missing" },
  { id: "recipeGeminiKey", name: secretCatalog.recipeGeminiKey.name, state: "missing" },
];

// The GitHub key loaded, and the AI in one of its states.
const withAi = (ai: AiChosen, loaded: SecretId[]): SecretsData => ({
  secrets: [
    { id: "githubIssuesToken", name, state: "loaded", loadedAt: "2026-12-10T15:00:00.000Z" },
    ...noAi.map((one): SecretShown =>
      loaded.includes(one.id)
        ? { ...one, state: "loaded", loadedAt: "2026-12-11T15:00:00.000Z", ending: "ab12" }
        : one,
    ),
  ],
  issuesRepo: "usuario-de-prueba/pedidos",
  ai,
  recipeModel: null,
  notices: [],
});

const withExpiry = (expiry: SecretExpiry): SecretsData => ({
  secrets: [
    { id: "githubIssuesToken", name, state: "loaded", loadedAt: "2026-12-10T15:00:00.000Z", expiry },
    ...noAi,
  ],
  ai: null,
  recipeModel: null,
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
    recipeModel: null,
    issuesRepo: "usuario-de-prueba/pedidos",
    notices,
  }),
  // ADR-0049 §3.6: an install that still has it in the server's configuration.
  server: (): SecretsData => ({
    secrets: [{ id: "githubIssuesToken", name, state: "server" }, ...noAi],
    ai: null,
    recipeModel: null,
    issuesRepo: "usuario-de-prueba/pedidos",
    notices: [],
  }),
  // RF-CF-16: the project is loaded, the key not yet.
  missing: (): SecretsData => ({
    secrets: [{ id: "githubIssuesToken", name, state: "missing" }, ...noAi],
    ai: null,
    recipeModel: null,
    issuesRepo: "usuario-de-prueba/pedidos",
    notices: [],
  }),
  // RF-LP-02: nothing loaded and no project for the requests yet.
  empty: (): SecretsData => ({
    secrets: [{ id: "githubIssuesToken", name, state: "missing" }, ...noAi],
    ai: null,
    recipeModel: null,
    issuesRepo: null,
    notices: [],
  }),
  // RF-CF-27: it expires in a year; within the month; it did.
  year: (): SecretsData => withExpiry({ at: "2027-12-29T15:00:00.000Z", stage: "far" }),
  expiring: (): SecretsData => withExpiry({ at: "2027-01-08T15:00:00.000Z", stage: "soon" }),
  expired: (): SecretsData => withExpiry({ at: "2026-12-14T15:00:00.000Z", stage: "past" }),
  // ADR-0034 §1, RF-CF-29: the model chosen without its key; in use, and how it has been going; another provider's, with few
  // attempts and the key of the one before still loaded.
  aiNoKey: (): SecretsData => withAi({ model: "gemini-3.5-flash-lite", figures: null }, []),
  aiGoogle: (): SecretsData =>
    withAi({ model: "gemini-3.5-flash-lite", figures: aiFiguresMock.many }, ["photoGeminiKey"]),
  aiClaude: (): SecretsData =>
    withAi({ model: "claude-haiku-5-5", figures: aiFiguresMock.few }, ["photoGeminiKey", "photoClaudeKey"]),
} satisfies Record<string, () => SecretsData>;

export type SecretsScenario = keyof typeof secretsMockData;

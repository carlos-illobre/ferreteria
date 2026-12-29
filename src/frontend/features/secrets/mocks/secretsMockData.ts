// Invented secrets for the mock backend of the secrets screen (P-23, ADR-0046): one scenario per state of the
// screen, taken from /secrets?secrets=<scenario>. Never a real value: the screen never gets one.
import type { SecretExpiry, SecretsData } from "@shared/secrets/types";

// ADR-0049 §3.4: yesterday someone replaced the GitHub key; everyone with the permission sees it.
const notices: SecretsData["notices"] = [
  {
    id: "secret-notice-1",
    place: "secrets",
    text: "Usuario de prueba reemplazó la clave de GitHub de los pedidos de lectores.",
    when: "Ayer, 18:40",
  },
];

// RF-CF-27: the notices of one about to expire, and of one that did.
const expiryNotice = (text: string): SecretsData["notices"] => [
  { id: "secret-notice-2", place: "secretsExpiry", text, when: "Hoy, 09:12" },
];

const name = "la clave de GitHub de los pedidos de lectores";

const withExpiry = (expiry: SecretExpiry, told: SecretsData["notices"]): SecretsData => ({
  secrets: [{ id: "githubIssuesToken", name, state: "loaded", loadedAt: "2026-12-10T15:00:00.000Z", expiry }],
  issuesRepo: "usuario-de-prueba/pedidos",
  notices: told,
});

export const secretsMockData = {
  default: (): SecretsData => ({
    secrets: [{ id: "githubIssuesToken", name, state: "loaded", loadedAt: "2026-12-10T15:00:00.000Z" }],
    issuesRepo: "usuario-de-prueba/pedidos",
    notices,
  }),
  // ADR-0049 §3.6: an install that still has it in the server's configuration.
  server: (): SecretsData => ({
    secrets: [{ id: "githubIssuesToken", name, state: "server" }],
    issuesRepo: "usuario-de-prueba/pedidos",
    notices: [],
  }),
  // RF-CF-16: the project is loaded, the key not yet.
  missing: (): SecretsData => ({
    secrets: [{ id: "githubIssuesToken", name, state: "missing" }],
    issuesRepo: "usuario-de-prueba/pedidos",
    notices: [],
  }),
  // RF-LP-02: nothing loaded and no project for the requests yet.
  empty: (): SecretsData => ({
    secrets: [{ id: "githubIssuesToken", name, state: "missing" }],
    issuesRepo: null,
    notices: [],
  }),
  // RF-CF-27: it expires in a year; within the month; it did.
  year: (): SecretsData => withExpiry({ at: "2027-12-29T15:00:00.000Z", stage: "far" }, []),
  expiring: (): SecretsData =>
    withExpiry(
      { at: "2027-01-08T15:00:00.000Z", stage: "soon" },
      expiryNotice(
        "La clave de GitHub de los pedidos de lectores vence el 08/01/2027. Después no se pueden pedir lectores para planillas nuevas: renovala antes.",
      ),
    ),
  expired: (): SecretsData =>
    withExpiry(
      { at: "2026-12-14T15:00:00.000Z", stage: "past" },
      expiryNotice(
        "La clave de GitHub de los pedidos de lectores venció el 14/12/2026: no se pueden pedir lectores para planillas nuevas. Hay que cargar una nueva.",
      ),
    ),
} satisfies Record<string, () => SecretsData>;

export type SecretsScenario = keyof typeof secretsMockData;

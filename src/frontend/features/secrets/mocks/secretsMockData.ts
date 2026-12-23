// Invented secrets for the mock backend of the secrets screen (P-23, ADR-0046): one scenario per state of the
// screen, taken from /secrets?secrets=<scenario>. Never a real value: the screen never gets one.
import type { SecretsData } from "../secretTypes";

// ADR-0049 §3.4: yesterday someone replaced the GitHub key; everyone with the permission sees it.
const notices: SecretsData["notices"] = [
  {
    id: "secret-notice-1",
    place: "secrets",
    text: "Usuario de prueba reemplazó la clave de GitHub de los pedidos de lectores.",
    when: "Ayer, 18:40",
  },
];

export const secretsMockData = {
  default: (): SecretsData => ({
    secrets: [
      { id: "githubIssuesToken", state: "saved", savedOn: "10/12/2026" },
      { id: "aiKey", state: "missing" },
    ],
    hasIssuesRepo: true,
    notices,
  }),
  // ADR-0049 §3.6: an install that still has it in the server's configuration.
  server: (): SecretsData => ({
    secrets: [
      { id: "githubIssuesToken", state: "server" },
      { id: "aiKey", state: "saved", savedOn: "02/12/2026" },
    ],
    hasIssuesRepo: true,
    notices: [],
  }),
  // RF-LP-02: nothing loaded and no project for the requests yet.
  empty: (): SecretsData => ({
    secrets: [
      { id: "githubIssuesToken", state: "missing" },
      { id: "aiKey", state: "missing" },
    ],
    hasIssuesRepo: false,
    notices: [],
  }),
} satisfies Record<string, () => SecretsData>;

export type SecretsScenario = keyof typeof secretsMockData;

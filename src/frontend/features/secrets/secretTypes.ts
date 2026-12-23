// RF-CF-16 ADR-0049 §3: what the secrets screen (P-23) shows of each service's secret, never its value. The
// contract (src/shared/secrets/, T1) takes these types over when the screen is connected.
import type { PermissionNotice } from "@shared/notices/types";

// The GitHub token of the reader requests (T3) and the key of the chosen AI provider (T4).
export type SecretId = "githubIssuesToken" | "aiKey";

// Loaded from this screen (with its day), only in the server's configuration (env, ADR-0049 §3.6), or missing.
export type SecretShown =
  | { id: SecretId; state: "saved"; savedOn: string }
  | { id: SecretId; state: "server" }
  | { id: SecretId; state: "missing" };

export interface SecretsData {
  secrets: SecretShown[];
  // RF-LP-02: the GitHub token is tested against the requests' project, which goes first (Datos públicos).
  hasIssuesRepo: boolean;
  notices: PermissionNotice[];
}

// Why a secret was not saved: the server tests it first (ADR-0049 §3.5).
export interface SecretRefused {
  refused: string;
}

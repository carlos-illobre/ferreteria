// RF-CF-16 ADR-0049 §3: the secrets screen against the backend (ADR-0028); mocks/api.ts has the same exports. Every
// action asks to confirm who acts first (RF-US-29). A key must never be kept on the device (ADR-0049 §3.1, «Lo que se
// pierde»), and the request layer keeps an action that waits for a confirmation in the tab: so the person confirms
// with «prepare», which carries nothing, when the load window opens, and the key goes unkept (if the confirmation ran
// out meanwhile, it fails at once and nothing is kept).
import { http } from "@lib/http/http";
import type {
  DeleteSecret,
  SaveIssuesRepo,
  SaveSecret,
  SaveSecretAnswer,
  SecretsData,
} from "@shared/secrets/types";

export const getSecrets = (): Promise<SecretsData> => http.get("/api/secrets/secrets");

// RF-US-29: confirmed who acts, the key may go.
export const saveSecretReady = (): Promise<{ isReady: true }> => http.prepare("/api/secrets/prepare");

// ADR-0049 §3.5: tested by the server first; it answers the screen as it is now, or why it was not kept.
export const saveSecret = (sent: SaveSecret): Promise<SaveSecretAnswer> =>
  http.postUnkept("/api/secrets/save", sent);

export const deleteSecret = (sent: DeleteSecret): Promise<SecretsData> =>
  http.post("/api/secrets/delete", sent);

// S3 SRV-2: the requests' project is no secret, so it may wait in the tab for the confirmation as any action; the
// server tests it with the key in use first.
export const saveIssuesRepo = (sent: SaveIssuesRepo): Promise<SaveSecretAnswer> =>
  http.post("/api/secrets/repo", sent);

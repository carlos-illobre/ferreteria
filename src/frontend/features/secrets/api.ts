// RF-CF-16 ADR-0049 §3: the secrets screen against the backend (ADR-0028); mocks/api.ts has the same exports. Every
// action asks to confirm who acts first (RF-US-29). A key must never be kept on the device (ADR-0049 §3.1, «Lo que se
// pierde»), so it never waits for a confirmation: the person confirms with «prepare», which carries nothing, when the
// load window opens, and if the confirmation ran out meanwhile the key fails at once and stays only in its window.
import { http } from "@lib/http/http";
import type { OpenAnomalies } from "@shared/anomalies/types";
import type { MailData, SaveMailClient, SaveMailClientAnswer } from "@shared/mail/types";
import type {
  DeleteSecret,
  SaveAiModel,
  SaveIssuesRepo,
  SaveRecipeModel,
  SaveSecret,
  SaveSecretAnswer,
  SecretsData,
} from "@shared/secrets/types";

export const getSecrets = (): Promise<SecretsData> => http.get("/api/secrets/secrets");

// RF-US-29: confirmed who acts, the key may go.
export const saveSecretReady = (): Promise<{ isReady: true }> => http.post("/api/secrets/prepare", {});

// ADR-0049 §3.5: tested by the server first; it answers the screen as it is now, or why it was not kept.
export const saveSecret = (sent: SaveSecret): Promise<SaveSecretAnswer> =>
  http.postUnkept("/api/secrets/save", sent);

export const deleteSecret = (sent: DeleteSecret, key: string): Promise<SecretsData> =>
  http.post("/api/secrets/delete", sent, key);

// S3 SRV-2: the requests' project is no secret, so it may wait for the confirmation as any action; the
// server tests it with the key in use first.
export const saveIssuesRepo = (sent: SaveIssuesRepo, key: string): Promise<SaveSecretAnswer> =>
  http.post("/api/secrets/repo", sent, key);

// ADR-0034 §1: neither is the model; tried with the key in use first.
export const saveAiModel = (sent: SaveAiModel, key: string): Promise<SaveSecretAnswer> =>
  http.post("/api/secrets/model", sent, key);

// ADR-0067 §9: the one of the suppliers' lists, the same way.
export const saveRecipeModel = (sent: SaveRecipeModel, key: string): Promise<SaveSecretAnswer> =>
  http.post("/api/secrets/recipeModel", sent, key);

// RF-CF-27: how many anomalies are open now that a key changed, for the menu: the one of a key about to expire closes with it.
export const getOpenAnomalyCount = async (): Promise<number> =>
  (await http.get<OpenAnomalies>("/api/anomalies/open")).open;

// CU-28: the business Gmail.
export const getMail = (): Promise<MailData> => http.get("/api/mail/mail");

// ADR-0062 §2: the keys of its Google project, as any key: never kept on the device.
export const saveMailClient = (sent: SaveMailClient): Promise<SaveMailClientAnswer> =>
  http.postUnkept("/api/mail/client", sent);

// The browser goes to Google and comes back to Claves de servicios (?mail=<result>).
export const getMailConnect = async (): Promise<never> => {
  const { url } = await http.post<{ url: string }>("/api/mail/connect", {});
  location.assign(url);
  return new Promise(() => undefined);
};

export const deleteMailbox = (key: string): Promise<MailData> => http.post("/api/mail/disconnect", {}, key);

// RF-CR-09: the same key on a retry sends it once.
export const saveMailTest = (key: string): Promise<MailData> => http.post("/api/mail/test", {}, key);

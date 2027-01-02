// The mock backend of the secrets screen (P-23, ADR-0046, RF-CF-16): what api.ts exports, answered in memory. The
// state comes from /secrets?secrets=<scenario> (secretsMockData). A key with «vencida» in it is refused as GitHub not
// taking it, one with «ghp_» as a classic token (ADR-0025 §4), one with «sin-permiso» as lacking the issues, one with
// «sin-etiquetas» as not proven, and one with «sin-respuesta» as GitHub not answering, as the server
// does with one that does not pass its test (ADR-0049 §3.5); the same words refuse a project (S3 SRV-2). Google says of
// one with «recien» that it does not know it yet.
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { MailData, SaveMailClient, SaveMailClientAnswer } from "@shared/mail/types";
import type {
  DeleteSecret,
  SaveAiModel,
  SaveIssuesRepo,
  SaveRecipeModel,
  SaveSecret,
  SaveSecretAnswer,
  SecretRefusal,
  SecretsData,
  SecretState,
} from "@shared/secrets/types";
import { mailMockData, type MailScenario } from "./mailMockData";
import { secretsMockData, type SecretsScenario } from "./secretsMockData";

const scenario = (): SecretsScenario => {
  const asked = new URLSearchParams(globalThis.location?.search).get("secrets");
  return asked && asked in secretsMockData ? (asked as SecretsScenario) : "default";
};

const state = keptMock(() => secretsMockData[scenario()]());

const withSecret = (id: SecretId, shown: SecretState): SecretsData => {
  const data = state.get();
  const secrets = data.secrets.map((one) => (one.id === id ? { id, name: one.name, ...shown } : one));
  state.set({ ...data, secrets });
  return state.get();
};

const refusals: [string, SecretRefusal][] = [
  ["vencida", "rejected"],
  ["ghp_", "wrongKind"],
  ["sin-permiso", "noAccess"],
  ["sin-etiquetas", "unproven"],
  ["sin-respuesta", "unreachable"],
  ["recien", "notYet"],
];

export const getSecrets = async (): Promise<SecretsData> => state.get();

// The mocks never ask to confirm who acts.
export const saveSecretReady = async (): Promise<{ isReady: true }> => ({ isReady: true });

// Tested, then kept; it answers the screen as it is now, or why it was not saved. Never the value back.
export const saveSecret = async ({ secret, value }: SaveSecret): Promise<SaveSecretAnswer> => {
  await mockDelay(900);
  const refusal = refusals.find(([word]) => value.includes(word))?.[1];
  if (refusal) return { isSaved: false, refusal };
  return { isSaved: true, data: withSecret(secret, { state: "loaded", loadedAt: new Date().toISOString() }) };
};

export const deleteSecret: (sent: DeleteSecret, key: string) => Promise<SecretsData> = async ({ secret }) => {
  await mockDelay(500);
  return withSecret(secret, { state: "missing" });
};

export const saveIssuesRepo: (sent: SaveIssuesRepo, key: string) => Promise<SaveSecretAnswer> = async ({
  repo,
}) => {
  await mockDelay(900);
  const refusal = refusals.find(([word]) => repo.includes(word))?.[1];
  if (refusal) return { isSaved: false, refusal };
  state.set({ ...state.get(), issuesRepo: repo });
  return { isSaved: true, data: state.get() };
};

// ADR-0034 §1: another model or kind of account starts without attempts.
export const saveAiModel: (sent: SaveAiModel, key: string) => Promise<SaveSecretAnswer> = async (sent) => {
  await mockDelay(500);
  state.set({ ...state.get(), ai: { ...sent, figures: null } });
  return { isSaved: true, data: state.get() };
};

// ADR-0067 §9.
export const saveRecipeModel: (sent: SaveRecipeModel, key: string) => Promise<SaveSecretAnswer> = async ({
  model,
}) => {
  await mockDelay(500);
  state.set({ ...state.get(), recipeModel: model });
  return { isSaved: true, data: state.get() };
};

// RF-CF-27: the mocks open none for a key.
export const getOpenAnomalyCount = async (): Promise<number> => openAnomalyCount.value;

// CU-28: the business Gmail, from /secrets?gmail=<scenario>.
const mailScenario = (): MailScenario => {
  const asked = new URLSearchParams(globalThis.location?.search).get("gmail");
  return asked && asked in mailMockData ? (asked as MailScenario) : "disconnected";
};

const mail = keptMock(() => mailMockData[mailScenario()]());

const withMail = (data: MailData): MailData => {
  mail.set(data);
  return data;
};

export const getMail = async (): Promise<MailData> => mail.get();

export const saveMailClient = async ({ id, secret }: SaveMailClient): Promise<SaveMailClientAnswer> => {
  await mockDelay(900);
  if (secret.includes("vencida")) return { isSaved: false, refusal: "rejected" };
  if (secret.includes("sin-respuesta")) return { isSaved: false, refusal: "unreachable" };
  return { isSaved: true, data: withMail({ ...mailMockData.disconnected(), clientId: id }) };
};

// There is no Google to go to: it comes back connected.
export const getMailConnect = async (): Promise<never> => {
  await mockDelay(500);
  withMail(mailMockData.connected());
  location.assign("/secrets?gmail=connected&mail=connected");
  return new Promise(() => undefined);
};

export const deleteMailbox: (key: string) => Promise<MailData> = async () => {
  await mockDelay(500);
  return withMail(mailMockData.disconnected());
};

export const saveMailTest: (key: string) => Promise<MailData> = async () => {
  await mockDelay(900);
  return withMail(mailMockData.tested());
};

// The mock backend of the secrets screen (P-23, ADR-0046, RF-CF-16): what api.ts exports, answered in memory. The
// state comes from /secrets?secrets=<scenario> (secretsMockData). A key with «vencida» in it is refused as GitHub not
// taking it, one with «ghp_» as a classic token (ADR-0025 §4), one with «sin-permiso» as lacking the issues, and one with «sin-respuesta» as GitHub not answering, as
// the server does with one that does not pass its test (ADR-0049 §3.5); the same words refuse a project (S3 SRV-2).
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type {
  DeleteSecret,
  SaveIssuesRepo,
  SaveSecret,
  SaveSecretAnswer,
  SecretRefusal,
  SecretsData,
  SecretState,
} from "@shared/secrets/types";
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
  ["sin-respuesta", "unreachable"],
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

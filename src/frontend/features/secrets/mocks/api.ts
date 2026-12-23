// The mock backend of the secrets screen (P-23, ADR-0046, RF-CF-16): what api.ts exports, answered in memory. The
// state comes from /secrets?secrets=<scenario> (secretsMockData). A key with «vencida» in it is refused, as the
// server does with one that does not pass its test (ADR-0049 §3.5).
import { keptMock } from "@lib/dev/keptMock";
import { mockDelay } from "@lib/dev/mockDelay";
import type { SecretId, SecretRefused, SecretsData, SecretShown } from "../secretTypes";
import { secretsMockData, type SecretsScenario } from "./secretsMockData";

const scenario = (): SecretsScenario => {
  const asked = new URLSearchParams(globalThis.location?.search).get("secrets");
  return asked && asked in secretsMockData ? (asked as SecretsScenario) : "default";
};

const state = keptMock(() => secretsMockData[scenario()]());

const withSecret = (shown: SecretShown): SecretsData => {
  const data = state.get();
  const next = { ...data, secrets: data.secrets.map((one) => (one.id === shown.id ? shown : one)) };
  state.set(next);
  return next;
};

const refusals: Record<SecretId, string> = {
  githubIssuesToken: "GitHub no aceptó esta clave: está vencida o mal copiada. No se guardó.",
  aiKey: "El servicio de lectura no aceptó esta clave: está vencida o mal copiada. No se guardó.",
};

export const getSecrets = async (): Promise<SecretsData> => state.get();

// Tested, then kept; it answers the screen as it is now, or why it was not saved. Never the value back.
export const saveSecret = async (id: SecretId, value: string): Promise<SecretsData | SecretRefused> => {
  await mockDelay(900);
  if (value.includes("vencida")) return { refused: refusals[id] };
  return withSecret({ id, state: "saved", savedOn: "11/12/2026" });
};

export const deleteSecret = async (id: SecretId): Promise<SecretsData> => {
  await mockDelay(500);
  return withSecret({ id, state: "missing" });
};

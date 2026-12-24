// Tests only: a store of the secrets screen on the mocks, and the tab's storage kept in memory (ADR-0049 §3.1: the
// tests read it to check a key never reaches it).
import { createSecrets } from "./createSecrets";
import { secretsMockData } from "./mocks/secretsMockData";
import { secretsActions } from "./secretsActions";
import type { SecretsStore } from "./SecretsContext";

export const loaded = (scenario: keyof typeof secretsMockData = "missing"): SecretsStore => {
  const secrets = createSecrets(secretsMockData[scenario]());
  return { ...secrets, ...secretsActions(secrets) };
};

export const asking = async (
  kind: "load" | "delete",
  scenario?: keyof typeof secretsMockData,
): Promise<SecretsStore> => {
  const store = loaded(scenario);
  await store.ask({ kind, id: "githubIssuesToken" });
  return store;
};

export const valuesOf = (device: Storage): string[] =>
  Array.from({ length: device.length }, (_, index) => String(device.getItem(String(device.key(index)))));

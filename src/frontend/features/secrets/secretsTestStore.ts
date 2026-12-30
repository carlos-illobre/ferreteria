// Tests only: a store of the secrets screen on the mocks.
import { createSecrets } from "./createSecrets";
import { secretsMockData } from "./mocks/secretsMockData";
import { secretsActions } from "./secretsActions";
import type { SecretsStore } from "./SecretsContext";

export const loaded = (scenario: keyof typeof secretsMockData = "missing"): SecretsStore => {
  const secrets = createSecrets(secretsMockData[scenario]());
  return { ...secrets, ...secretsActions(secrets) };
};

export const asking = async (
  kind: "load" | "delete" | "renew",
  scenario?: keyof typeof secretsMockData,
): Promise<SecretsStore> => {
  const store = loaded(scenario);
  await store.ask({ kind, id: "githubIssuesToken" });
  return store;
};

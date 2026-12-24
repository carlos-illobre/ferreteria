// P-23: the store of the secrets screen shared by its pieces (read it with useSecrets).
import { createContext } from "preact";
import type { Secrets } from "./createSecrets";
import type { SecretsActions } from "./secretsActions";

export type SecretsStore = Secrets & SecretsActions;

export const SecretsContext = createContext<SecretsStore | null>(null);

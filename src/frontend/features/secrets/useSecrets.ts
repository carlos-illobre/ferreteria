// P-23: every piece of the secrets screen reads the same store.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { SecretsContext, type SecretsStore } from "./SecretsContext";

export const useSecrets = (): SecretsStore => useStore(SecretsContext);

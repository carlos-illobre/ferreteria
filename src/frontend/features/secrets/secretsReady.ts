// RF-US-29 ADR-0049 §3.1: before a key is typed, the person confirms who acts (saveSecretReady carries nothing). On the
// computer that goes to Google and back: the key being loaded is remembered in the tab (only which one, never a value)
// so the load window opens again by itself once the screen is back.
import { personValue } from "@domain/KeptForPerson/personValue";
import { secretIds, type SecretId } from "@shared/secrets/secretCatalog";
import { saveSecretReady } from "./api";

const KEY = "secretsLoading";

export const secretsReady = async (id: SecretId): Promise<void> => {
  personValue.write(KEY, id);
  try {
    await saveSecretReady();
  } finally {
    personValue.write(KEY, null);
  }
};

// The key whose load window waited for the confirmation away from the page, once.
export const takeSecretLoading = (): SecretId | null => {
  const id = personValue.read(KEY);
  personValue.write(KEY, null);
  return secretIds.find((one) => one === id) ?? null;
};

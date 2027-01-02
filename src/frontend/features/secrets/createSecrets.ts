// P-23 RF-CF-16 ADR-0049 §3: the store of the secrets screen: what the server sent (never a value), which window is
// open, what is on its way, why the last key was not kept (refused or not sent), and whether the person just
// confirmed again.
import { signal, type Signal } from "@preact/signals";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SecretRefusal, SecretsData } from "@shared/secrets/types";

// Loading (or replacing) a key, deleting one, reading how to renew one (RF-CF-27), or changing the GitHub project the key works on (S3 SRV-2);
// or choosing an AI model, which is of no key (ADR-0034 §1, ADR-0067 §9).
export type SecretAsking =
  { kind: "load" | "delete" | "repo" | "renew"; id: SecretId } | { kind: "model" } | { kind: "recipeModel" };

export interface Secrets {
  data: Signal<SecretsData>;
  asking: Signal<SecretAsking | null>;
  isBusy: Signal<boolean>;
  // ADR-0049 §3.5: why the server's test refused the last key (or project) typed.
  refusal: Signal<SecretRefusal | null>;
  // RF-US-29: the confirmation ran out while the key was typed; confirmed again, it is sent once more.
  isConfirmedAgain: Signal<boolean>;
  // ADR-0049 §3.1 (S3 PAN-1): the last try could not reach the server; the window says so and «Probar y guardar»
  // tries again, so the key is never kept anywhere but in the open window.
  hasFailed: Signal<boolean>;
}

export const createSecrets = (data: SecretsData): Secrets => ({
  data: signal(data),
  asking: signal(null),
  isBusy: signal(false),
  refusal: signal(null),
  isConfirmedAgain: signal(false),
  hasFailed: signal(false),
});

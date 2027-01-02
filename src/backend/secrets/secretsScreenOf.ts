// GET /api/secrets/secrets (P-23, RF-CF-29, ADR-0049 §3.1): the secrets screen, and of each loaded key of an AI its last
// characters, to tell which one it is; never of any other secret, nor of one too short. Only here: the answer of an action
// is kept for its retries (Idempotency-Key), and nothing of a key is ever kept outside its file.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { secretFile, secretsDirOf } from "@backend/app/secretFiles";
import { aiProviderIds, aiProviders } from "@shared/reading/aiProviders";
import type { SecretId } from "@shared/secrets/secretCatalog";
import type { SecretsData, SecretShown } from "@shared/secrets/types";
import { securityLimits } from "@shared/security/securityLimits";
import { secretFileOf, secretsOf } from "./secretsOf";

const aiKeys = new Set<SecretId>(
  aiProviderIds.flatMap((id) => [aiProviders[id].key, aiProviders[id].recipeKey]),
);

const withEnding = async (dir: string, secret: SecretShown): Promise<SecretShown> => {
  if (!aiKeys.has(secret.id)) return secret;
  const { shown, keyAtLeast } = securityLimits.photoKeyEnding;
  const key = (await secretFile(dir, secretFileOf(secret.id)))?.value ?? "";
  return key.length < keyAtLeast ? secret : { ...secret, ending: key.slice(-shown) };
};

export const secretsScreenOf = async (c: Context<AppEnv>): Promise<SecretsData> => {
  const data = await secretsOf(c);
  const dir = secretsDirOf(c.var.filesDir);
  return { ...data, secrets: await Promise.all(data.secrets.map((secret) => withEnding(dir, secret))) };
};

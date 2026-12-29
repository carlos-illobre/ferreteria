// What the secrets screen shows (P-23, RF-CF-16, ADR-0049 §3.1 and §3.6): each secret of the catalogue as loaded on
// a day, only in the server's env, or missing, never its value nor a part of it; the GitHub project of the
// requests as it is (RF-LP-02, S3 SRV-2); and the notices of both its places for whoever holds their permission.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { noticesOf } from "@backend/app/noticesOf";
import { publicSetting } from "@backend/app/publicSetting";
import { secretExpiryOf } from "@backend/app/secretExpiry";
import { readSecret, secretFile, secretsDirOf, type SecretName } from "@backend/app/secretFiles";
import { secretCatalog, secretIds, type SecretId } from "@shared/secrets/secretCatalog";
import type { SecretShown, SecretsData, SecretState } from "@shared/secrets/types";

// The file's name as app/secretFiles knows it.
export const secretFileOf = (id: SecretId): SecretName => secretCatalog[id].file as SecretName;

// S3 SRV-8: loaded is decided by the same reading every use makes (an empty file is none); the file's date says when.
const stateOf = async (dir: string, id: SecretId): Promise<SecretState> => {
  const file = await secretFile(dir, secretFileOf(id));
  if (file) return { state: "loaded", loadedAt: file.writtenAt.toISOString() };
  const inEnv = await readSecret(dir, secretFileOf(id), process.env);
  return inEnv ? { state: "server" } : { state: "missing" };
};

export const secretShown = async (filesDir: string, id: SecretId): Promise<SecretShown> => ({
  id,
  name: secretCatalog[id].name,
  ...(await stateOf(secretsDirOf(filesDir), id)),
});

// RF-CF-27: with the day it expires, and its notice left if it is time.
const withExpiry = async (c: Context<AppEnv>, id: SecretId): Promise<SecretShown> => {
  const shown = await secretShown(c.var.filesDir, id);
  const expiry = shown.state === "missing" ? undefined : await secretExpiryOf(c.var.db, id, c.var.clock());
  return expiry ? { ...shown, expiry } : shown;
};

export const secretsOf = async (c: Context<AppEnv>): Promise<SecretsData> => {
  const { db, permissions } = c.var;
  return {
    secrets: await Promise.all(secretIds.map((id) => withExpiry(c, id))),
    issuesRepo: await publicSetting(db, "issuesRepo"),
    notices: await noticesOf(db, { permissions, now: c.var.clock(), places: ["secrets", "secretsExpiry"] }),
  };
};

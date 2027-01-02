// What the secrets screen shows (P-23, RF-CF-16, ADR-0049 §3.1 and §3.6): each secret of the catalogue as loaded on
// a day, only in the server's env, or missing, never its value nor a part of it; the GitHub project of the
// requests as it is (RF-LP-02, S3 SRV-2); the AI model
// with how it has been going (RF-CF-29); and the notices of the place «secrets» for whoever holds their permission.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { noticesOf } from "@backend/app/noticesOf";
import { publicSetting } from "@backend/app/publicSetting";
import { secretExpiryOf } from "@backend/app/secretExpiry";
import { readSecret, secretFile, secretsDirOf, type SecretName } from "@backend/app/secretFiles";
import { aiFiguresOf } from "@backend/reading/aiFiguresOf";
import { aiChoice } from "@backend/reading/aiInUse";
import { recipeModel } from "@backend/reading/writerInUse";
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

// RF-CF-27: with the day it expires.
const withExpiry = async (c: Context<AppEnv>, id: SecretId): Promise<SecretShown> => {
  const shown = await secretShown(c.var.filesDir, id);
  const expiry = shown.state === "missing" ? undefined : await secretExpiryOf(c.var.db, id, c.var.clock());
  return expiry ? { ...shown, expiry } : shown;
};

const aiOf = async (c: Context<AppEnv>): Promise<SecretsData["ai"]> => {
  const choice = await aiChoice(c.var.db);
  return choice && { ...choice, figures: await aiFiguresOf(c.var.db, choice, c.var.clock()) };
};

export const secretsOf = async (c: Context<AppEnv>): Promise<SecretsData> => {
  const { db, permissions } = c.var;
  return {
    secrets: await Promise.all(secretIds.map((id) => withExpiry(c, id))),
    issuesRepo: await publicSetting(db, "issuesRepo"),
    ai: await aiOf(c),
    recipeModel: await recipeModel(db),
    notices: await noticesOf(db, { permissions, now: c.var.clock(), places: ["secrets"] }),
  };
};

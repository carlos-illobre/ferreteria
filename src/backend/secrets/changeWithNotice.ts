// S3 SRV-1 (RF-CF-16, ADR-0049 §3.4): a secret's file changes only together with its notice to everyone with
// secrets.manage. The notice is written in a transaction that commits once the file is changed; if anything fails
// on the way, the file goes back to what it was (its value and its date) and the notice is never written, so the
// audit's «rejected» is true: nothing changed. A changed secret is never left without its notice.
import { utimes } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { saveSecretExpiry } from "@backend/app/secretExpiry";
import { openNotice } from "@backend/app/openNotice";
import {
  deleteSecret,
  secretFile,
  secretsDirOf,
  writeSecret,
  type SecretFile,
  type SecretName,
} from "@backend/app/secretFiles";
import type { SecretId } from "@shared/secrets/secretCatalog";
import { secretFileOf } from "./secretsOf";

export interface SecretChange {
  secret: SecretId;
  // The new value, or null to delete it.
  value: string | null;
  // RF-CF-27: when the new one expires, if its service said so.
  expiresAt: string | null;
  kind: "secretLoaded" | "secretReplaced" | "secretDeleted";
  // Who acts, as the notice names them.
  who: string;
}

// Written and dated by the application's clock, the day the screen shows («Cargada el <fecha>»).
const put = async (dir: string, name: SecretName, kept: SecretFile | undefined): Promise<void> => {
  if (!kept) return deleteSecret(dir, name);
  await writeSecret(dir, name, kept.value);
  await utimes(join(dir, name), kept.writtenAt, kept.writtenAt);
};

export const changeWithNotice = async (c: Context<AppEnv>, change: SecretChange): Promise<void> => {
  const dir = secretsDirOf(c.var.filesDir);
  const name = secretFileOf(change.secret);
  const before = await secretFile(dir, name);
  const now = c.var.clock();
  const after = change.value === null ? undefined : { value: change.value, writtenAt: now };
  try {
    await c.var.db.transaction().execute(async (trx) => {
      const params = { who: change.who, secret: change.secret };
      await openNotice(trx, { kind: change.kind, params, now });
      await saveSecretExpiry(trx, { id: change.secret, expiresAt: change.expiresAt, now });
      await put(dir, name, after);
    });
  } catch (error) {
    await put(dir, name, before);
    throw error;
  }
};

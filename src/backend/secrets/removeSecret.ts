// POST /api/secrets/delete (RF-CF-16, ADR-0049 §3.4 and §3.6): a secret loaded from the screen is deleted, together
// with the notice to everyone with secrets.manage of who did it (S3 SRV-1), one change of the secret at a time
// (S3 SRV-13). Its env value, if the server has one, stays: only SSH changes env. With nothing loaded there is
// nothing to delete nor to tell, and the audit says it was refused (S3 SRV-7). The answer is the screen as it is now.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { personName } from "@backend/app/personName";
import { secretCatalog } from "@shared/secrets/secretCatalog";
import type { DeleteSecret, SecretsData } from "@shared/secrets/types";
import { changeWithNotice } from "./changeWithNotice";
import { secretLock } from "./secretLock";
import { secretShown, secretsOf } from "./secretsOf";

const remove = async (c: Context<AppEnv>, { secret }: DeleteSecret): Promise<void> => {
  const targets = [{ kind: "secret", id: secret, name: secretCatalog[secret].name }];
  if ((await secretShown(c.var.filesDir, secret)).state !== "loaded") {
    auditSummary({ targets, rejected: "secret_not_loaded" });
    return;
  }
  auditSummary({ targets });
  const who = await personName(c.var.db, c.var.session.userId);
  await changeWithNotice(c, { secret, value: null, expiresAt: null, kind: "secretDeleted", who });
};

export const removeSecret = async (c: Context<AppEnv>, sent: DeleteSecret): Promise<SecretsData> => {
  await secretLock(sent.secret, () => remove(c, sent));
  return secretsOf(c);
};

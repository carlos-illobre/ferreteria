// POST /api/secrets/delete (RF-CF-16, ADR-0049 §3.4 and §3.6): a secret loaded from the screen is deleted and everyone
// with secrets.manage gets the notice of who did it. Its env value, if the server has one, stays: only SSH changes
// env. With nothing loaded there is nothing to delete nor to tell. The answer is the screen as it is now.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { openNotice } from "@backend/app/openNotice";
import { personName } from "@backend/app/personName";
import { deleteSecret, secretsDirOf } from "@backend/app/secretFiles";
import { secretCatalog } from "@shared/secrets/secretCatalog";
import type { DeleteSecret, SecretsData } from "@shared/secrets/types";
import { secretFileOf, secretShown, secretsOf } from "./secretsOf";

export const removeSecret = async (c: Context<AppEnv>, { secret }: DeleteSecret): Promise<SecretsData> => {
  const { db, filesDir, session } = c.var;
  auditSummary({ targets: [{ kind: "secret", id: secret, name: secretCatalog[secret].name }] });
  if ((await secretShown(filesDir, secret)).state !== "loaded") return secretsOf(c);
  await deleteSecret(secretsDirOf(filesDir), secretFileOf(secret));
  const params = { who: await personName(db, session.userId), secret };
  await openNotice(db, { kind: "secretDeleted", params, now: c.var.clock() });
  return secretsOf(c);
};

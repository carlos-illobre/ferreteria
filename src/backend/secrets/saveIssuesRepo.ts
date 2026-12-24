// POST /api/secrets/repo (RF-CF-16, RF-LP-02, ADR-0049 §3–4, S3 SRV-2): the GitHub project of the requests, set next
// to its token because it decides where the token's power goes. With a key in use (loaded or in the server's env), it
// is tested there first with the same test as the key (§3.5): refused, nothing changes and the answer says why. Kept,
// in public_setting with the notice to everyone with secrets.manage, in one transaction; one change of the GitHub
// key or its project at a time (S3 SRV-13). The answer is the screen as it is now.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { openNotice } from "@backend/app/openNotice";
import { personName } from "@backend/app/personName";
import { readSecret, secretsDirOf } from "@backend/app/secretFiles";
import type { SaveIssuesRepo, SaveSecretAnswer, SecretRefusal } from "@shared/secrets/types";
import { secretLock } from "./secretLock";
import { secretRefusalCodes } from "./secretRefusalCodes";
import { secretFileOf, secretsOf } from "./secretsOf";
import { testGithubToken } from "./testGithubToken";

const tested = async (c: Context<AppEnv>, repository: string): Promise<SecretRefusal | null> => {
  const dir = secretsDirOf(c.var.filesDir);
  const token = await readSecret(dir, secretFileOf("githubIssuesToken"), process.env);
  return token ? testGithubToken({ token, repository, fetch }) : null;
};

const keep = async (c: Context<AppEnv>, repo: string): Promise<void> => {
  const { db } = c.var;
  const now = c.var.clock();
  const who = await personName(db, c.var.session.userId);
  await db.transaction().execute(async (trx) => {
    const updatedAt = now.toISOString();
    await trx
      .insertInto("public_setting")
      .values({ id: "issuesRepo", value: repo, updated_at: updatedAt })
      .onConflict((conflict) => conflict.column("id").doUpdateSet({ value: repo, updated_at: updatedAt }))
      .execute();
    await openNotice(trx, { kind: "issuesRepoChanged", params: { who, repo }, now });
  });
};

export const saveIssuesRepo = (c: Context<AppEnv>, { repo }: SaveIssuesRepo): Promise<SaveSecretAnswer> =>
  secretLock("githubIssuesToken", async () => {
    const refusal = await tested(c, repo);
    if (refusal) {
      auditSummary({ rejected: secretRefusalCodes[refusal] });
      return { isSaved: false, refusal };
    }
    await keep(c, repo);
    return { isSaved: true, data: await secretsOf(c) };
  });

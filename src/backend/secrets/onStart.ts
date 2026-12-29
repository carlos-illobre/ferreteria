// At start (RF-CF-16, ADR-0049 §3.2, S3 SRV-9): a write of a secret cut by a stop leaves its temporary, with the
// value inside, in data/secrets/; nothing writes there before serving, so whatever temporary is there now goes.
// RF-CF-27: once the server listens, GitHub is asked with the token in use, which tells when it expires (one loaded
// before the app kept that day gets it here); not answering, at the next start. Not in preproduction (RF-CF-26).
import { backupEnvironmentOf } from "@shared/backup/backupEnvironment";
import type { AfterListen, StartContext } from "@backend/app/featureModules";
import { githubRequest, issueTarget } from "@backend/app/githubIssues";
import { forgetCutWrites, secretsDirOf } from "@backend/app/secretFiles";

const answerSeconds = 30;

const askExpiry = async (start: StartContext): Promise<void> => {
  const target = await issueTarget({ ...start, env: process.env }, fetch);
  await githubRequest(target, "", { method: "GET", signal: AbortSignal.timeout(answerSeconds * 1000) });
};

export const onStart = async (start: StartContext): Promise<AfterListen> => {
  await forgetCutWrites(secretsDirOf(start.filesDir));
  return async () => {
    if (backupEnvironmentOf(process.env["BACKUP_ENVIRONMENT"])) await askExpiry(start).catch(() => undefined);
  };
};

// RF-CF-27, ADR-0049 §3.7: at start and once a day, the server looks by itself whether the GitHub key is about to expire: it asks
// GitHub with the key in use, whose answer tells the day (one loaded before the app kept it gets it here), and opens the
// anomaly of its stage. Not answering, the day already known counts. In preproduction GitHub is not asked (RF-CF-26).
import { backupEnvironmentOf } from "@shared/backup/backupEnvironment";
import type { StartContext } from "./featureModules";
import { githubExpiry } from "./githubExpiry";
import { githubRequest, issueTarget } from "./githubIssues";
import { readSecret, secretsDirOf } from "./secretFiles";
import { openSecretExpiring, saveSecretExpiry } from "./secretExpiry";

const answerSeconds = 30;
const id = "githubIssuesToken";

const askGithub = async (run: StartContext): Promise<void> => {
  const target = await issueTarget({ ...run, env: process.env }, fetch);
  const signal = AbortSignal.timeout(answerSeconds * 1000);
  const response = await githubRequest(target, "", { method: "GET", signal });
  // Taken and without a day (with one, heard keeps it): the key in use does not expire, whatever the one before did.
  if (response.ok && !githubExpiry(response))
    await saveSecretExpiry(run.db, { id, expiresAt: null, now: run.clock() });
};

export const checkSecretExpiry = async (run: StartContext): Promise<void> => {
  const { db, clock, filesDir } = run;
  // Taken out of the server's env by hand, nothing expires.
  if (!(await readSecret(secretsDirOf(filesDir), "github-issues-token", process.env)))
    return saveSecretExpiry(db, { id, expiresAt: null, now: clock() });
  if (backupEnvironmentOf(process.env["BACKUP_ENVIRONMENT"])) await askGithub(run).catch(() => undefined);
  await openSecretExpiring(db, id, clock());
};

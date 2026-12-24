// RF-LP-04, ADR-0025 §3: a pending sheet whose parser was asked for, once its issue is closed (the parser was
// delivered) and still no parser reads it, says «El lector nuevo no la reconoce» and the issue gets a comment; without
// GitHub it is tried at the next start. Asked once the server listens, in the background (S3 SRV-4), one sheet after
// another: with GitHub not answering, the start never waits on it. Only production and
// tests do it: preproduction's requests came with production's copy (RF-CF-26, S7 SRV-5), and an environment nobody
// knows may be preproduction too.
import { backupEnvironmentOf } from "@shared/backup/backupEnvironment";
import type { AfterListen, StartContext } from "@backend/app/featureModules";
import { githubIssues, issueTarget, type IssueTarget } from "@backend/app/githubIssues";

const NOT_RECOGNIZED = [
  "El lector nuevo no reconoce la planilla real (RF-LP-04): sigue pendiente y su anomalía, abierta.",
  "Hace falta corregir el lector con esta planilla; en la anomalía se puede pedir otra vez, con una muestra nueva.",
].join("\n\n");

// The issue's target, or null when the server has no token or no repository (ADR-0049 §3.6, §4).
const targetOrNull = (start: StartContext): Promise<IssueTarget | null> =>
  issueTarget({ ...start, env: process.env }, fetch).catch(() => null);

export interface AwaitingParser {
  id: string;
  issue: number;
}

// Still waiting on that same issue: the server serves meanwhile, and someone may have asked again.
const tellNotRecognized = async (start: StartContext, { id, issue }: AwaitingParser) => {
  const target = await targetOrNull(start);
  if (!target || !(await githubIssues.isClosed(issue, target))) return;
  await githubIssues.comment(issue, NOT_RECOGNIZED, target);
  await start.db
    .updateTable("supplier_sheet")
    .set({ parser_request_state: "notRecognized" })
    .where("id", "=", id)
    .where("parser_request_state", "=", "waiting")
    .where("parser_issue_number", "=", issue)
    .execute();
};

export const askGithubLater =
  (start: StartContext, awaiting: AwaitingParser[]): AfterListen =>
  async () => {
    if (!backupEnvironmentOf(process.env["BACKUP_ENVIRONMENT"])) return;
    for (const sheet of awaiting) await tellNotRecognized(start, sheet).catch(() => undefined);
  };

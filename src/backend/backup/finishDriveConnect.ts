// The return of «Conectar Google Drive» (CU-20 «conectar», RF-CF-08, ADR-0048 §3.2 to §3.5): the code is traded with
// Google on the server, and Drive is connected only with the owner's verified account (OWNER_EMAIL), drive.file and a
// refresh token. Another account's tokens are given back to Google; with the owner's account, a grant that cannot be
// used is only dropped, since giving it back would end the owner's whole grant, the connection already kept
// included. Either way nothing is saved and everything stays as it was. Then the folder, the token in
// data/secrets/drive-token (out of the database, so never in a copy) and the notice for everyone with backups.manage.
import type { Kysely } from "kysely";
import type { DriveConnectResult } from "@shared/backup/types";
import { openNotice } from "@backend/app/openNotice";
import { writeSecret } from "@backend/app/secretFiles";
import type { Database } from "@backend/db/schema";
import type { BackupConfig } from "./backupConfig";
import type { DriveConnectChecks } from "./driveConnectStates";
import { ensureDriveFolder } from "./driveFolder";
import { driveGoogle, type DriveGrant } from "./driveGoogle";
import { driveClient } from "./drive/driveClient";
import { DriveError } from "./drive/driveError";
import type { DriveDeps } from "./drive/driveFetch";
import { personName } from "@backend/app/personName";

export interface DriveReturn {
  db: Kysely<Database>;
  config: BackupConfig;
  deps: DriveDeps;
  secretsDir: string;
  now: Date;
  // Who started it, for the notice.
  userId: string;
  currentUrl: URL;
  checks: DriveConnectChecks;
}

// Whether the folder is ready; Drive unreachable or refusing is not connecting. Anything else is a fault of the app.
const isFolderReady = (r: DriveReturn, accessToken: string): Promise<boolean> =>
  ensureDriveFolder({ ...r, drive: driveClient({ ...r.deps, token: accessToken }) }).then(
    () => true,
    (error: unknown) => {
      if (error instanceof DriveError) return false;
      throw error;
    },
  );

// Why this grant does not connect Drive, or the refresh token to keep once its folder is ready.
type Verdict = { refused: DriveConnectResult } | { refreshToken: string };

const verdictOf = async (r: DriveReturn, grant: DriveGrant): Promise<Verdict> => {
  if (grant.email !== r.config.ownerEmail) return { refused: "otherAccount" };
  if (!grant.refreshToken || !grant.hasDriveFile) return { refused: "notConnected" };
  const isReady = await isFolderReady(r, grant.accessToken);
  return isReady ? { refreshToken: grant.refreshToken } : { refused: "notConnected" };
};

// Another account's grant goes back to Google; the owner's is only dropped.
const refuse = async (
  r: DriveReturn,
  grant: DriveGrant,
  refused: DriveConnectResult,
): Promise<DriveConnectResult> => {
  if (refused === "otherAccount") await driveGoogle.revoke(r.deps, grant.refreshToken ?? grant.accessToken);
  return refused;
};

const keep = async (r: DriveReturn, refreshToken: string): Promise<DriveConnectResult> => {
  await writeSecret(r.secretsDir, "drive-token", refreshToken);
  const who = await personName(r.db, r.userId);
  await openNotice(r.db, { kind: "backupDriveConnected", params: { who }, now: r.now });
  return "connected";
};

export const finishDriveConnect = async (r: DriveReturn): Promise<DriveConnectResult> => {
  const grant = await driveGoogle
    .exchange({ client: r.config.client, fetch: r.deps.fetch, currentUrl: r.currentUrl, checks: r.checks })
    .catch(() => undefined);
  if (!grant) return "notConnected";
  const verdict = await verdictOf(r, grant);
  return "refused" in verdict ? refuse(r, grant, verdict.refused) : keep(r, verdict.refreshToken);
};

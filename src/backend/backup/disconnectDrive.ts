// «Desconectar» (CU-20 «desconectar», ADR-0048 §3): the refresh token is given back to Google and its file deleted, so
// no copy goes to Drive any more; what is already in Drive stays. Everyone with backups.manage sees who did it. With
// nothing connected there is nothing to do nor to tell.
import type { Kysely } from "kysely";
import type { BackupConnection } from "@shared/backup/types";
import { auditSummary } from "@backend/app/audit";
import { openNotice } from "@backend/app/openNotice";
import { deleteSecret, readSecret } from "@backend/app/secretFiles";
import type { Database } from "@backend/db/schema";
import { driveGoogle } from "./driveGoogle";
import type { DriveDeps } from "./drive/driveFetch";
import { personName } from "@backend/app/personName";

export interface DriveDisconnect {
  db: Kysely<Database>;
  deps: DriveDeps;
  secretsDir: string;
  now: Date;
  userId: string;
}

export const disconnectDrive = async (d: DriveDisconnect): Promise<{ connection: BackupConnection }> => {
  const token = await readSecret(d.secretsDir, "drive-token", {});
  if (token === undefined) {
    auditSummary({ rejected: "not_connected" });
    return { connection: "disconnected" };
  }
  await driveGoogle.revoke(d.deps, token);
  await deleteSecret(d.secretsDir, "drive-token");
  const who = await personName(d.db, d.userId);
  await openNotice(d.db, { kind: "backupDriveDisconnected", params: { who }, now: d.now });
  return { connection: "disconnected" };
};

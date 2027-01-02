// «Desconectar» (CU-20 «desconectar», ADR-0048 §3): the refresh token is given back to Google and its file deleted, so
// no copy goes to that Drive any more, the others untouched (RF-CF-31); what is already there stays. Everyone with backups.view sees who did it. With
// nothing connected there is nothing to do nor to tell.
import type { Kysely } from "kysely";
import type { BackupConnection } from "@shared/backup/types";
import { auditSummary } from "@backend/app/audit";
import { openNotice } from "@backend/app/openNotice";
import { deleteSecret, readSecret, secretsDirOf } from "@backend/app/secretFiles";
import type { Database } from "@backend/db/schema";
import { changeDrive, connectedSlots, driveRowOf, tokenNameOf } from "./drives";
import { driveGoogle } from "./driveGoogle";
import type { DriveDeps } from "./drive/driveFetch";
import { personName } from "@backend/app/personName";

export interface DriveDisconnect {
  db: Kysely<Database>;
  deps: DriveDeps;
  filesDir: string;
  now: Date;
  userId: string;
  slot: number;
}

// Connected while one is left.
const connectionOf = async (filesDir: string): Promise<{ connection: BackupConnection }> => ({
  connection: (await connectedSlots(filesDir)).length > 0 ? "connected" : "disconnected",
});

export const disconnectDrive = async (d: DriveDisconnect): Promise<{ connection: BackupConnection }> => {
  const secretsDir = secretsDirOf(d.filesDir);
  const row = await driveRowOf(d.db, d.slot);
  const token = await readSecret(secretsDir, tokenNameOf(d.slot), {});
  // One Google cut has no token left: disconnecting it only takes it off the screen.
  await changeDrive(d.db, d.slot, { cut_at: null, connected_at: null });
  if (token === undefined) {
    if (!row?.cutAt) auditSummary({ rejected: "not_connected" });
    return connectionOf(d.filesDir);
  }
  await driveGoogle.revoke(d.deps, token);
  await deleteSecret(secretsDir, tokenNameOf(d.slot));
  const who = await personName(d.db, d.userId);
  await openNotice(d.db, { kind: "backupDriveDisconnected", params: { who, drive: d.slot }, now: d.now });
  return connectionOf(d.filesDir);
};

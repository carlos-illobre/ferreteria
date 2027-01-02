// RF-CF-31, ADR-0048 §16: the Google Drives of the copies. The first is the one of the owner's account, as it always was:
// backup_drive and data/secrets/drive-token, which the version before this one reads too; the others, each of the
// account of another SuperAdministrador, in backup_drive_more and a token file of their own. One is connected while its token is there.
import type { Kysely } from "kysely";
import { driveSlots } from "@shared/backup/driveSlots";
import { deleteSecret, secretFile, secretsDirOf, type SecretName } from "@backend/app/secretFiles";
import type { Database } from "@backend/db/schema";

export interface DriveRow {
  slot: number;
  // null: the owner's.
  userId: string | null;
  installId: string;
  folderId: string | null;
  connectedAt: string | null;
  cutAt: string | null;
  // RF-CF-32.
  filesFolderId: string | null;
}

// secretFiles.ts refuses a name it does not know.
export const tokenNameOf = (slot: number): SecretName =>
  (slot === 1 ? "drive-token" : `drive-token-${slot}`) as SecretName;

const columns = [
  "install_id as installId",
  "folder_id as folderId",
  "connected_at as connectedAt",
  "cut_at as cutAt",
  "files_folder_id as filesFolderId",
] as const;

// Every Drive there ever was, also those no longer connected: its folder is used again when it comes back (§3.5).
export const driveRows = async (db: Kysely<Database>): Promise<DriveRow[]> => {
  const first = await db.selectFrom("backup_drive").select(columns).limit(1).execute();
  const more = await db
    .selectFrom("backup_drive_more")
    .select(["slot", "user_id as userId", ...columns])
    .orderBy("slot")
    .execute();
  return [...first.map((row) => ({ ...row, slot: 1, userId: null })), ...more];
};

export const driveRowOf = async (db: Kysely<Database>, slot: number): Promise<DriveRow | undefined> =>
  (await driveRows(db)).find((row) => row.slot === slot);

// The places whose token is there; one that cannot be read is too, and what opens it says so: it stops no other Drive.
export const connectedSlots = async (filesDir: string): Promise<number[]> => {
  const dir = secretsDirOf(filesDir);
  const slots: number[] = [];
  for (const slot of driveSlots)
    if (await secretFile(dir, tokenNameOf(slot)).then(Boolean, () => true)) slots.push(slot);
  return slots;
};

type Change = Partial<
  Pick<Database["backup_drive"], "folder_id" | "connected_at" | "cut_at" | "files_folder_id">
>;

export const changeDrive = async (db: Kysely<Database>, slot: number, change: Change): Promise<void> => {
  if (slot === 1) await db.updateTable("backup_drive").set(change).execute();
  else await db.updateTable("backup_drive_more").set(change).where("slot", "=", slot).execute();
};

// Cut by Google (invalid_grant): its token goes, so nothing is tried again until someone connects it (ADR-0048 §3).
export const forgetCutDrive = async (
  { db, filesDir, clock }: { db: Kysely<Database>; filesDir: string; clock: () => Date },
  slot: number,
): Promise<void> => {
  await deleteSecret(secretsDirOf(filesDir), tokenNameOf(slot));
  await changeDrive(db, slot, { cut_at: clock().toISOString() });
};

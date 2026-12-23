// Tests only (plan C9): a server ready to copy into the invented Drive of C7, never Google. Its own data folder (the
// snapshot goes to data/backup-tmp/ beside data/files/), the refresh token in data/secrets/, a folder in Drive with
// this app's mark and the connection in backup_drive. The database is testApp's invented one: no real document or
// photo ever goes into a copy.
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Kysely } from "kysely";
import { securityLimits } from "@shared/security/securityLimits";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import { testApp } from "@backend/app/testApp";
import { openDatabase } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import type { CopyContext } from "./copyRun";
import { driveClient } from "./drive/driveClient";
import {
  fakeAccessToken,
  fakeDrive,
  fakeDriveDeps,
  fakeGoogleEnv,
  fakeRefreshToken,
  type FakeDrive,
} from "./drive/driveFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { driveMark, type DriveMarkContent } from "./drive/driveMark";

export const installId = "0193f0c0-0000-7000-8000-000000000001";
export const copyEnv = { ...fakeGoogleEnv, BACKUP_APP: "ferrebress", BACKUP_ENVIRONMENT: "pruebas" };

export interface CopyBench {
  db: Kysely<Database>;
  drive: FakeDrive;
  context: CopyContext;
  folderId: string;
  dataDir: string;
  setNow(instant: string): void;
  // The files in the folder, but the mark, not in the trash.
  copies(): FakeDriveFile[];
}

export const thisMark = (createdAt: string): DriveMarkContent => ({
  app: "ferrebress",
  environment: "pruebas",
  installId,
  createdAt,
  format: 1,
});

export const copyBench = async (mark = thisMark("2026-12-16T15:00:00.000Z")): Promise<CopyBench> => {
  const { db } = await testApp();
  const dataDir = mkdtempSync(join(tmpdir(), "ferrebress-data-"));
  const filesDir = join(dataDir, "files");
  mkdirSync(filesDir);
  await writeSecret(secretsDirOf(filesDir), "drive-token", fakeRefreshToken);
  const drive = fakeDrive();
  const client = driveClient({ ...fakeDriveDeps(drive), token: fakeAccessToken });
  const folderId = await client.createFolder({ name: "pruebas", description: "Copias de prueba" });
  await driveMark.write(client, folderId, mark);
  await db
    .insertInto("backup_drive")
    .values({ install_id: installId, folder_id: folderId, created_at: mark.createdAt })
    .execute();
  let now = "2026-12-16T15:00:00.000Z";
  const google = { fetch: drive.fetch, wait: async (): Promise<void> => undefined };
  // A disk with room, whatever the free space of the one running the tests.
  const context: CopyContext = {
    db,
    clock: () => new Date(now),
    filesDir,
    env: copyEnv,
    google,
    freeSpace: async () => 50,
    restoreBytes: securityLimits.restoreDatabaseBytes,
  };
  const copies = (): FakeDriveFile[] =>
    [...drive.files.values()].filter(
      (file) => file.parents.includes(folderId) && !file.trashed && !file.name.startsWith("marca-"),
    );
  return { db, drive, context, folderId, dataDir, setNow: (instant) => (now = instant), copies };
};

// The .db.gz of a copy, restored to a database of its own.
export const restored = (file: FakeDriveFile): Kysely<Database> => {
  const path = join(mkdtempSync(join(tmpdir(), "ferrebress-restored-")), "restored.db");
  writeFileSync(path, gunzipSync(file.bytes));
  return openDatabase(path);
};

export const leftovers = (bench: CopyBench): string[] =>
  readdirSync(bench.dataDir).filter((name) => name !== "files" && name !== "secrets");

// A datum of the business that changed (Proveedores).
export const addSupplier = async (bench: CopyBench, id: string, name = `Proveedor ${id}`): Promise<void> => {
  await bench.db
    .insertInto("supplier")
    .values({ id, name, created_at: "2026-12-16T15:00:00.000Z" })
    .execute();
};

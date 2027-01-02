// Tests only (RF-CF-31): a server that copies to two invented Google Drives (never Google), each of its own account with its own
// tokens: the owner's (copyBench) and another SuperAdministrador's.
import type { Kysely } from "kysely";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import type { Database } from "@backend/db/schema";
import { copyBench, thisMark, type CopyBench } from "./copyFixtures";
import { driveClient } from "./drive/driveClient";
import { fakeDrive, fakeDriveDeps, type FakeDrive } from "./drive/driveFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { driveMark } from "./drive/driveMark";
import { runCopy, type CopyOutcome } from "./runCopy";

export const secondInstallId = "0193f0c0-0000-7000-8000-000000000002";
export const secondUser = "usuario-del-segundo-drive";
const at = "2026-12-16T15:00:00.000Z";

export interface TwoDrives extends CopyBench {
  second: FakeDrive;
  secondFolderId: string;
  secondCopies(): FakeDriveFile[];
}

// Each request goes to the Drive whose token it carries.
export const fetchOf =
  (drives: readonly FakeDrive[]): typeof fetch =>
  (input, init = {}) => {
    const signed = new Headers(init.headers).get("authorization");
    const refresh = new URLSearchParams(String(init.body)).get("refresh_token");
    const own = drives.find(
      ({ accessToken, refreshToken }) =>
        signed === `Bearer ${accessToken}` || (signed === null && refresh === refreshToken),
    );
    return (own ?? (drives[0] as FakeDrive)).fetch(input, init);
  };

export const addSuperAdmin = async (db: Kysely<Database>, id: string, email: string): Promise<void> => {
  await db
    .insertInto("authorized_user")
    .values({ id, email, created_at: at, last_seen_at: null, removed_at: null })
    .execute();
  await db.insertInto("user_role").values({ user_id: id, role_id: "superAdmin" }).execute();
};

export const twoDrives = async (): Promise<TwoDrives> => {
  const bench = await copyBench();
  const second = fakeDrive("-dos");
  const client = driveClient({ ...fakeDriveDeps(second), token: second.accessToken });
  const folderId = await client.createFolder({ name: "pruebas", description: "Copias de prueba" });
  await driveMark.write(client, folderId, { ...thisMark(at), installId: secondInstallId });
  await addSuperAdmin(bench.db, secondUser, "segundo@ejemplo.com");
  await writeSecret(secretsDirOf(bench.context.filesDir), "drive-token-2", second.refreshToken);
  await bench.db
    .insertInto("backup_drive_more")
    .values({
      ...{ slot: 2, user_id: secondUser, install_id: secondInstallId, folder_id: folderId },
      ...{ created_at: at, connected_at: at, cut_at: null },
    })
    .execute();
  bench.context.google.fetch = fetchOf([bench.drive, second]);
  return {
    ...bench,
    ...{ second, secondFolderId: folderId },
    secondCopies: () =>
      [...second.files.values()].filter(
        (file) => file.parents.includes(folderId) && !file.trashed && !file.name.startsWith("marca-"),
      ),
  };
};

// Today's copy at that hour (UTC).
export const copyAt = (bench: TwoDrives, hour: string): Promise<CopyOutcome> => {
  bench.setNow(`2026-12-16T${hour}:00.000Z`);
  return runCopy(bench.context, "frequent");
};

// Every anomaly opened, with the Drive it is about.
export const openTypes = async (bench: TwoDrives): Promise<[string, string][]> =>
  (await bench.db.selectFrom("anomaly").select(["type", "data"]).orderBy("id").execute()).map(
    ({ type, data }) => [type, String((JSON.parse(String(data)) as { drive?: number }).drive)],
  );

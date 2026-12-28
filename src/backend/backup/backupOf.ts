// What «Copias de seguridad» shows (CU-20 «ver el estado», RF-CF-12, RF-CF-13, RF-CF-20, ADR-0048 §3 and §11.10): how
// the copies are connected, never the account; the state, the record and the settings; and the notices of the place
// «backups». Without the copies configured, or in an environment without copies (preproduction, RF-CF-23), only that
// and the notices («Se restauró la copia…»). Without Drive connected, nothing of Drive and nothing scheduled: the
// record and the settings still show.
import type { Context } from "hono";
import type { BackupConnection, BackupData } from "@shared/backup/types";
import type { AppEnv } from "@backend/app/appEnv";
import { noticesOf } from "@backend/app/noticesOf";
import { readSecret, secretsDirOf } from "@backend/app/secretFiles";
import { backupConfigOf, isWithoutCopies } from "./backupConfig";
import { driveNotShown, driveShown } from "./driveShown";
import { nextShown } from "./nextShown";
import { readBackupSettings } from "./readBackupSettings";
import { runsShown } from "./runsShown";
import { settingsShown } from "./settingsShown";
import { uncopiedHours } from "./uncopiedHours";

const unconfigured: Omit<BackupData, "notices"> = {
  ...driveNotShown,
  connection: "unconfigured",
  lastCopy: null,
  lastTest: null,
  nextCopy: null,
  nextTest: null,
  uncopiedHours: null,
  runs: [],
  settings: [],
};

// Nothing but the notices: in an environment without copies, or on a server without them configured.
const bareState = (): Omit<BackupData, "notices"> =>
  isWithoutCopies(process.env) ? { ...unconfigured, connection: "noCopies" } : unconfigured;

const notScheduled = { nextCopy: null, nextTest: null };

const isConnected = async (filesDir: string): Promise<boolean> =>
  (await readSecret(secretsDirOf(filesDir), "drive-token", {})) !== undefined;

export const backupOf = async (c: Context<AppEnv>): Promise<BackupData> => {
  const { db, permissions, filesDir } = c.var;
  const now = c.var.clock();
  const notices = await noticesOf(db, { permissions, now, places: ["backups"] });
  const config = backupConfigOf(process.env);
  if (!config) return { ...bareState(), notices };
  const { environment } = config;
  const settings = await readBackupSettings(db, environment);
  const connection: BackupConnection = (await isConnected(filesDir)) ? "connected" : "disconnected";
  const connected = connection === "connected";
  return {
    connection,
    ...(connected ? await driveShown(db, { settings, environment, now }) : driveNotShown),
    ...(connected ? await nextShown(db, { environment, now }) : notScheduled),
    ...(await runsShown(db, now)),
    uncopiedHours: await uncopiedHours(db, now),
    settings: settingsShown(settings, environment),
    notices,
  };
};

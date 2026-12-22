// The data of Copias de seguridad (CU-20, RF-CF-12, RF-CF-20, ADR-0048 §2, §9, §11.9): what each operation is and
// what the screen shows of them.
import type { InferOutput } from "valibot";
import type { PermissionNotice } from "../notices/types";
import type { BackupSettingId, BackupSettingUnit } from "./backupSettings";
import type { saveBackupSettingsSchema } from "./schemas";

// A copy, a restore test, a restore (from the terminal) or an alert of the copies (§11.10).
export type BackupOperation = "copy" | "test" | "restore" | "alert";

// The kind of a copy, as its file names it (§2, capa 4; §7).
export type BackupCopyKind = "frecuente" | "diaria" | "semanal" | "mensual" | "anual" | "manual";

// unchanged: a scheduled copy skipped because the business data did not change since the last good one (§6).
export type BackupRunStatus = "running" | "done" | "unchanged" | "failed";

// unconfigured: the server lacks BACKUP_APP, BACKUP_ENVIRONMENT, OWNER_EMAIL or the sign-in's Google client (§2,
// CU-20); disconnected: no Drive token.
export type BackupConnection = "unconfigured" | "disconnected" | "connected";

// How «Conectar Google Drive» came back from Google (CU-20, §3): the browser ends on /admin?drive=<result>.
export type DriveConnectResult = "connected" | "otherAccount" | "notConnected";

// One line of the record of the operations (RF-CF-20).
export interface BackupRunShown {
  id: string;
  operation: BackupOperation;
  copyKind: BackupCopyKind | null;
  status: BackupRunStatus;
  // «Hoy, 09:12».
  when: string;
  sizeBytes: number | null;
  // Why it failed or what the alert says, in plain words (backupReasons); «Sin cambios desde la copia de las
  // 15:00»; null when it went well.
  text: string | null;
}

// How many copies of one kind are kept and how much they take in Drive.
export interface BackupKept {
  kind: BackupCopyKind;
  count: number;
  bytes: number;
}

// One setting with its range in this server's environment («Entre 1 y 8») and its initial value («Volver a 2»).
export interface BackupSettingShown {
  id: BackupSettingId;
  unit: BackupSettingUnit;
  value: number;
  initial: number;
  min: number;
  max: number;
}

// The screen (RF-CF-12): the connection, the state of the copies, the record, the settings and the notices of the
// place «backups».
export interface BackupData {
  connection: BackupConnection;
  // «Mové la carpeta…», with the link that opens it, until the first good copy (§3.4).
  folderToMove: { name: string; url: string } | null;
  lastCopy: BackupRunShown | null;
  lastTest: (BackupRunShown & { durationMs: number | null }) | null;
  kept: BackupKept[];
  // «Hoy, 15:00»; null while nothing is scheduled (not connected).
  nextCopy: string | null;
  nextTest: string | null;
  nextAnnualDeleted: { year: number; when: string } | null;
  // The last monthly or annual copy to copy by hand to the safekeeping folder (§11.6), with the link that opens it.
  toSafekeep: { name: string; url: string } | null;
  // «Hay cambios sin copiar desde hace N horas», over the threshold only.
  uncopiedHours: number | null;
  runs: BackupRunShown[];
  settings: BackupSettingShown[];
  notices: PermissionNotice[];
}

// §3: what Google's consent ended in, as the server sends the browser back to Administración (?drive=<result>).
export type DriveConnectResult = "connected" | "otherAccount" | "cancelled";

// «Hacer una copia ahora»: started, or another copy was already running («Ya se está haciendo una copia»).
export interface CopyNowAnswer {
  isAlreadyRunning: boolean;
}

export type SaveBackupSettings = InferOutput<typeof saveBackupSettingsSchema>;

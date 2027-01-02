// The data of Copias de seguridad (CU-20, RF-CF-12, RF-CF-20, ADR-0048 §2, §9, §11.9): what each operation is and
// what the screen shows of them.
import type { InferOutput } from "valibot";
import type { PermissionNotice } from "../notices/types";
import type { BackupSettingId, BackupSettingUnit } from "./backupSettings";
import type { SpaceFacts } from "./estimateSpace";
import type { saveBackupSettingsSchema } from "./schemas";

// A copy, a restore test, a restore (from the terminal) or an alert of the copies (§11.10).
export type BackupOperation = "copy" | "test" | "restore" | "alert";

// The kind of a copy, as its file names it (§2, capa 4; §7).
export type BackupCopyKind = "frecuente" | "diaria" | "semanal" | "mensual" | "anual" | "manual";

// unchanged: a scheduled copy skipped because the business data did not change since the last good one (§6).
export type BackupRunStatus = "running" | "done" | "unchanged" | "failed";

// unconfigured: the server lacks BACKUP_APP, BACKUP_ENVIRONMENT, OWNER_EMAIL or the sign-in's Google client (§2,
// CU-20); noCopies: its environment makes no copies (preproduction, RF-CF-23); disconnected: no Drive token.
export type BackupConnection = "unconfigured" | "noCopies" | "disconnected" | "connected";

// How «Conectar Google Drive» came back from Google (CU-20, §3): the browser ends on /backups?drive=<result>.
// RF-CF-31: sameAccount, one already connected; noPlace, every other place is taken.
export type DriveConnectResult = "connected" | "otherAccount" | "sameAccount" | "noPlace" | "notConnected";

// RF-CF-31: one Google Drive of the copies, by its number, never by its account (RF-CF-08).
export interface BackupDriveShown {
  slot: number;
  // false: Google cut it; it waits to be connected again or disconnected.
  isConnected: boolean;
  // «03/12, 10:00»; null: connected before it was kept.
  since: string | null;
  // The last copy that got there.
  lastGood: string | null;
  copies: number;
  bytes: number;
  // When the last copy went; null: not known, or an account without a limit.
  freeBytes: number | null;
  // Why the last copy is not there, in plain words.
  problem: string | null;
  // «Mové la carpeta…», with the link that opens it, until its first good copy (§3.4).
  // And the folder of the files, the first time (RF-CF-32).
  foldersToMove: { name: string; url: string }[];
  // RF-CF-32: what the files already there take.
  filesBytes: number;
  // RF-CF-32: how many files are left to send, and why the last one did not go.
  filesPending: number;
  filesProblem: string | null;
}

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
  drives: BackupDriveShown[];
  // Whether one more may be connected (securityLimits.backupDrives).
  hasDrivePlace: boolean;
  // RF-CF-32: the real sizes the estimate comes from; null without the copies configured.
  space: SpaceFacts | null;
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

// RF-CF-33: what may be recovered: a good copy of Google Drive, or the database of before an earlier recovery.
export interface RecoverCopy {
  // The copy's file name, or the database's of before.
  id: string;
  // «Mar 12/01, 15:00».
  when: string;
  // null: the database of before.
  kind: BackupCopyKind | null;
  // RF-CF-34: it goes with its full one.
  isIncremental: boolean;
  sizeBytes: number;
  // The Google Drives that have it; none, this server.
  drives: number[];
}

// A copy brought, checked and up to date apart, with what going back to it would lose.
export interface RecoverPlan {
  id: string;
  when: string;
  kind: BackupCopyKind | null;
  // «14 ventas por $ 120.000», «2 recepciones»…
  lost: string[];
  // Who stays out and which roles change, as the terminal says it.
  notes: string[];
  // Files it names that are nowhere.
  missingFiles: number;
  // What would be lost is no longer what was shown when it was confirmed: it was not recovered, and this is as of now.
  hasChanged: boolean;
}

// idle: nothing asked. failed: why, in plain words; nothing was touched.
export interface RecoverState {
  stage: "idle" | "preparing" | "ready" | "failed" | "recovering";
  plan: RecoverPlan | null;
  problem: string | null;
}

// The screen of it: with the databases of before kept on this server, each as big as the one in use, until they are deleted.
export interface RecoverData extends RecoverState {
  befores: RecoverCopy[];
}

// «Hacer una copia ahora»: started, or another copy was already running («Ya se está haciendo una copia»).
export interface CopyNowAnswer {
  isAlreadyRunning: boolean;
}

export type SaveBackupSettings = InferOutput<typeof saveBackupSettingsSchema>;

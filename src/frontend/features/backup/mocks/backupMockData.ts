// The invented states of «Copias de seguridad» (CU-20, RF-CF-12, RF-CF-13, RF-CF-20) for the mock backend: one per
// scenario of /backups?backup=<scenario> (pnpm dev, the previews and the visual tests). Friday 11/12 at 10:00, the
// shop open Monday to Friday from 9 to 17, a copy every 2 hours and the restore test every 7 days.
import { backupReasons, type BackupReason } from "@shared/backup/backupReasons";
import { backupSettingNames, type NamedBackupSettingId } from "@shared/backup/backupSettingNames";
import { backupSettings } from "@shared/backup/backupSettings";
import { backupSettingRange, backupSettingValues } from "@shared/backup/backupSettingValue";
import type { BackupData, BackupDriveShown, BackupRunShown, BackupSettingShown } from "@shared/backup/types";
import type { SpaceFacts } from "@shared/backup/estimateSpace";
import { noticeKinds } from "@shared/notices/noticeKinds";
import type { PermissionNotice } from "@shared/notices/types";

export type BackupScenario =
  | "default"
  | "several"
  | "unconfigured"
  | "noCopies"
  | "disconnected"
  | "new"
  | "failed"
  | "running"
  | "busy";

const MB = 1_000_000;
const folderUrl = "https://drive.google.com/drive/folders/carpeta-de-prueba";
const fileUrl = "https://drive.google.com/file/d/copia-de-prueba/view";

const initials = backupSettingValues({}, "produccion");

export const settingsOf = (
  values: Partial<Record<NamedBackupSettingId, number>> = {},
): BackupSettingShown[] =>
  (Object.keys(backupSettingNames) as NamedBackupSettingId[]).map((id) => ({
    id,
    unit: backupSettings[id].unit,
    value: values[id] ?? initials[id],
    initial: initials[id],
    ...backupSettingRange(id, "produccion"),
  }));

const notice = (id: string, text: string, when: string): PermissionNotice => ({
  id,
  place: "backups",
  text,
  when,
});

const kinds = noticeKinds;
const usualNotices: PermissionNotice[] = [
  notice(
    "backup-notice-1",
    kinds.backupSafekeep.text({ kind: "mensual", environment: "produccion" }),
    "01/12, 17:20",
  ),
  notice(
    "backup-notice-2",
    kinds.backupSettingChanged.text({
      who: "Usuario de prueba",
      setting: backupSettingNames.backupEveryHours,
      before: "4 horas",
      after: "2 horas",
    }),
    "Ayer, 18:05",
  ),
];

const run = (more: Partial<BackupRunShown> & Pick<BackupRunShown, "id" | "when">): BackupRunShown => ({
  operation: "copy",
  copyKind: "frecuente",
  status: "done",
  sizeBytes: 12.6 * MB,
  text: null,
  ...more,
});

const usualRuns: BackupRunShown[] = [
  run({ id: "run-1", when: "Ayer, 17:15", copyKind: "diaria", sizeBytes: 12.9 * MB }),
  run({ id: "run-2", when: "Ayer, 15:00", sizeBytes: 12.8 * MB }),
  run({
    id: "run-3",
    when: "Ayer, 13:00",
    status: "unchanged",
    sizeBytes: null,
    text: "Sin cambios desde la copia de las 11:00",
  }),
  run({ id: "run-4", when: "Ayer, 11:00" }),
  run({ id: "run-5", when: "09/12, 17:15", copyKind: "diaria" }),
  run({ id: "run-6", when: "09/12, 10:42", copyKind: "manual", sizeBytes: 12.5 * MB }),
  run({ id: "run-7", when: "08/12, 18:00", operation: "test", copyKind: null, sizeBytes: null }),
  run({ id: "run-8", when: "08/12, 17:15", copyKind: "semanal", sizeBytes: 12.4 * MB }),
  run({ id: "run-9", when: "04/12, 08:40", operation: "restore", copyKind: null, sizeBytes: null }),
];

const kept = [
  { kind: "frecuente", count: 8, bytes: 101 * MB },
  { kind: "diaria", count: 7, bytes: 88 * MB },
  { kind: "semanal", count: 4, bytes: 49 * MB },
  { kind: "mensual", count: 11, bytes: 128 * MB },
  { kind: "anual", count: 1, bytes: 9 * MB },
  { kind: "manual", count: 2, bytes: 25 * MB },
] as const;

// RF-CF-32: what the estimate comes from.
const space: SpaceFacts = {
  copyBytes: 12.9 * MB,
  incrementalBytes: null,
  monthlyGrowthBytes: 0.8 * MB,
  files: {
    photos: { count: 214, bytes: 31 * MB },
    documents: { count: 3, bytes: 1.1 * MB },
    sheets: { count: 9, bytes: 14.2 * MB },
    captures: { count: 6, bytes: 2.4 * MB },
  },
};

const firstDrive: BackupDriveShown = {
  ...{ slot: 1, isConnected: true, since: "20/11, 09:30", lastGood: "Ayer, 17:15" },
  ...{
    copies: 33,
    bytes: 413 * MB,
    freeBytes: 11_400 * MB,
    problem: null,
    foldersToMove: [],
    filesBytes: 0,
    filesPending: 0,
    filesProblem: null,
  },
};

const usual: BackupData = {
  connection: "connected",
  drives: [firstDrive],
  hasDrivePlace: true,
  space,
  lastCopy: usualRuns[0] ?? null,
  lastTest: {
    ...run({ id: "run-7", when: "08/12, 18:00", operation: "test", copyKind: null }),
    durationMs: 252_000,
  },
  kept: kept.map((one) => ({ ...one })),
  nextCopy: "Hoy, 11:00",
  nextTest: "15/12, 18:00",
  nextAnnualDeleted: { year: 2016, when: "08/01/2027" },
  toSafekeep: { name: "ferrebress-produccion-2026-11-30T2015Z-mensual.db.gz", url: fileUrl },
  uncopiedHours: null,
  runs: usualRuns,
  settings: settingsOf(),
  notices: usualNotices,
};

const several: BackupData = {
  ...usual,
  drives: [
    firstDrive,
    {
      ...{ slot: 2, isConnected: true, since: "02/12, 11:20", lastGood: "Ayer, 11:00" },
      ...{
        copies: 29,
        bytes: 366 * MB,
        freeBytes: 0,
        foldersToMove: [],
        filesBytes: 0,
        filesPending: 0,
        filesProblem: null,
      },
      problem: backupReasons.driveFull.text({}),
    },
  ],
  lastCopy: usualRuns[0] ? { ...usualRuns[0], text: "No llegó a Google Drive 2" } : null,
  runs: usualRuns.map((one, at) => (at < 2 ? { ...one, text: "No llegó a Google Drive 2" } : one)),
};

const empty: BackupData = {
  ...usual,
  drives: [],
  lastCopy: null,
  lastTest: null,
  kept: [],
  nextCopy: null,
  nextTest: null,
  nextAnnualDeleted: null,
  toSafekeep: null,
  runs: [],
  notices: [],
};

// RF-CF-12: every reason in plain words, newest first: the copies that could not be made, the tests and the alerts.
const failedReasons: [BackupReason, string][] = [
  ["unreachable", "Hoy, 09:00"],
  ["uncopiedChanges", "Hoy, 09:00"],
  ["accessCut", "Ayer, 17:15"],
  ["notConnected", "Ayer, 15:00"],
  ["driveFull", "Ayer, 13:00"],
  ["driveRefused", "Ayer, 11:00"],
  ["folderMissing", "09/12, 17:15"],
  ["wrongFolder", "09/12, 15:00"],
  ["noSpace", "09/12, 13:00"],
  ["badDatabase", "09/12, 11:00"],
  ["uploadChanged", "08/12, 18:40"],
  ["testNotUpToDate", "08/12, 18:00"],
  ["testDownloadChanged", "08/12, 18:00"],
  ["testDamaged", "08/12, 18:00"],
  ["testRowsChanged", "08/12, 18:00"],
  ["testSlow", "08/12, 18:00"],
  ["sizeJump", "08/12, 17:15"],
  ["copyMissing", "08/12, 17:15"],
  ["driveMissed", "07/12, 17:15"],
];

const reasonParams: Record<string, object> = {
  testSlow: { minutes: 41 },
  uncopiedChanges: { hours: 6 },
  sizeJump: { percent: 64, isSmaller: true },
  driveMissed: { drive: 2 },
  copyMissing: { name: "ferrebress-produccion-2026-12-05T1400Z-frecuente.db.gz" },
};

const reasonText = (reason: BackupReason): string =>
  (backupReasons[reason].text as (params: object) => string)(
    reasonParams[reason] ?? { copy: "La copia anual de 2026" },
  );

const operationOf = (reason: BackupReason): BackupRunShown["operation"] => {
  if (reason in reasonParams) return "alert";
  return reason.startsWith("test") ? "test" : "copy";
};

const failedRuns = failedReasons.map(([reason, when], index) => {
  const operation = operationOf(reason);
  return run({
    id: `failed-${index}`,
    when,
    operation,
    copyKind: operation === "copy" ? "frecuente" : null,
    status: operation === "alert" ? "done" : "failed",
    sizeBytes: null,
    text: reasonText(reason),
  });
});

const failedTest = failedRuns.find(({ operation, status }) => operation === "test" && status === "failed");

const failed: BackupData = {
  ...usual,
  lastCopy: failedRuns[0] ?? null,
  lastTest: failedTest ? { ...failedTest, durationMs: 2_460_000 } : null,
  uncopiedHours: 6,
  runs: failedRuns,
};

const running: BackupData = {
  ...usual,
  lastCopy: run({ id: "run-0", when: "Hoy, 10:00", copyKind: "manual", status: "running", sizeBytes: null }),
};

export const backupMockData: Record<BackupScenario, () => BackupData> = {
  default: () => usual,
  busy: () => usual,
  running: () => running,
  failed: () => failed,
  unconfigured: () => ({
    ...empty,
    connection: "unconfigured",
    hasDrivePlace: false,
    space: null,
    settings: [],
  }),
  // RF-CF-31: two Drives, the second without room since yesterday.
  several: () => several,
  // RF-CF-23: preproduction, after a copy of production was restored in it.
  noCopies: () => ({
    ...empty,
    connection: "noCopies",
    hasDrivePlace: false,
    space: null,
    settings: [],
    notices: [
      notice(
        "backup-notice-5",
        kinds.backupRestored.text({ name: "ferrebress-produccion-2026-12-10T2015Z-diaria.db.gz" }),
        "Hoy, 08:30",
      ),
    ],
  }),
  disconnected: () => ({
    ...empty,
    connection: "disconnected",
    notices: [
      notice(
        "backup-notice-3",
        kinds.backupDriveDisconnected.text({ who: "Usuario de prueba" }),
        "Hoy, 09:40",
      ),
    ],
  }),
  new: () => ({
    ...empty,
    drives: [
      {
        ...firstDrive,
        ...{ since: "Hoy, 10:00", lastGood: null, copies: 0, bytes: 0, freeBytes: null },
        foldersToMove: [{ name: "produccion", url: folderUrl }],
      },
    ],
    nextCopy: "Hoy, 11:00",
    nextTest: "15/12, 18:00",
    notices: [
      notice("backup-notice-4", kinds.backupDriveConnected.text({ who: "Usuario de prueba" }), "Hoy, 10:00"),
    ],
  }),
};

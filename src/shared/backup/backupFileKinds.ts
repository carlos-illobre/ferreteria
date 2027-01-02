// RF-CF-32, ADR-0048 §17: what may go in the copies besides the database, each with its switch, off at first. Never the secrets
// nor the photos for the AI test.
import type { BackupSettingId, BackupSettingValues } from "./backupSettings";

export const backupFileKinds = ["photos", "documents", "sheets", "captures"] as const;

export type BackupFileKind = (typeof backupFileKinds)[number];

export const fileKindSettings = {
  photos: "backupFilesPhotos",
  documents: "backupFilesDocuments",
  sheets: "backupFilesSheets",
  captures: "backupFilesCaptures",
} as const satisfies Record<BackupFileKind, BackupSettingId>;

export const chosenFileKinds = (settings: Pick<BackupSettingValues, FileSetting>): BackupFileKind[] =>
  backupFileKinds.filter((kind) => settings[fileKindSettings[kind]] === 1);

type FileSetting = (typeof fileKindSettings)[BackupFileKind];

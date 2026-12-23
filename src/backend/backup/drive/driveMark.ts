// The mark of the copies' folder (ADR-0048 §2, capa 3; RF-CF-11): marca-<app>-<ambiente>.json, written when the
// folder is made and read before every copy. A folder that is gone or in the trash is missing; one without the mark,
// or whose mark names another app or environment, is not this system's, and nothing is uploaded to it. Another
// installId with the same app and environment (a restore on another machine) is accepted: the caller records it.
import * as v from "valibot";
import { backupEnvironments, type BackupEnvironment } from "@shared/backup/backupEnvironment";
import type { DriveClient } from "./driveClient";
import { DriveError } from "./driveError";
import type { DriveFile } from "./driveFile";

const markSchema = v.object({
  app: v.pipe(v.string(), v.maxLength(100)),
  environment: v.picklist(backupEnvironments),
  installId: v.pipe(v.string(), v.maxLength(100)),
  createdAt: v.pipe(v.string(), v.maxLength(100)),
  format: v.literal(1),
});

export type DriveMarkContent = v.InferOutput<typeof markSchema>;

interface MarkOf {
  folderId: string;
  app: string;
  environment: BackupEnvironment;
}

const nameOf = (app: string, environment: BackupEnvironment): string => `marca-${app}-${environment}.json`;

const write = (drive: DriveClient, folderId: string, mark: DriveMarkContent): Promise<DriveFile> =>
  drive.upload({
    folderId,
    name: nameOf(mark.app, mark.environment),
    mimeType: "application/json",
    bytes: Buffer.from(JSON.stringify(mark)),
  });

const contentOf = (bytes: Buffer): unknown => {
  try {
    return JSON.parse(bytes.toString("utf8"));
  } catch {
    return null;
  }
};

const isMarkOf = (mark: DriveMarkContent | undefined, { app, environment }: MarkOf): boolean =>
  mark?.app === app && mark.environment === environment;

const check = async (
  drive: DriveClient,
  { folderId, app, environment }: MarkOf,
): Promise<DriveMarkContent> => {
  if (!(await drive.hasFolder(folderId))) throw new DriveError("folderMissing");
  const found = (await drive.list(folderId)).find(({ name }) => name === nameOf(app, environment));
  if (!found) throw new DriveError("wrongFolder");
  const mark = v.safeParse(markSchema, contentOf(await drive.download(found.id)));
  if (!mark.success || !isMarkOf(mark.output, { folderId, app, environment }))
    throw new DriveError("wrongFolder");
  return mark.output;
};

export const driveMark = { nameOf, write, check };

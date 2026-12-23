// The narrow border with Google Drive v3 (ADR-0048 §1, §9; RF-CF-05, RF-CF-11; plan C7): the folder, listing it,
// one file's size and checksums, downloading, the trash and the space used, by plain fetch over HTTPS (no Google
// SDK). With drive.file Google shows the app only what it created (§2, capa 1). The token stays in this closure.
import * as v from "valibot";
import { driveFileFields, driveFileSchema, driveListSchema, type DriveFile } from "./driveFile";
import type { DriveDeps } from "./driveFetch";
import {
  driveApi,
  driveSender,
  filesUrl,
  jsonHeaders,
  jsonOf,
  parsedFromDrive,
  validDriveId,
  type DriveSender,
} from "./driveSender";
import { uploadToDrive, type DriveUpload } from "./uploadToDrive";

const folderType = "application/vnd.google-apps.folder";
const bytesSchema = v.pipe(v.string(), v.regex(/^\d{1,20}$/), v.transform(Number));
const createdSchema = v.object({ id: v.string() });
const folderSchema = v.object({ mimeType: v.string(), trashed: v.boolean() });
// Without a limit (an account with unlimited space) Drive leaves it out.
const quotaSchema = v.object({
  storageQuota: v.object({ usage: bytesSchema, limit: v.optional(bytesSchema) }),
});

export interface DriveClient {
  // The id of a new folder in the root of Mi unidad (§3.4).
  createFolder(folder: { name: string; description: string }): Promise<string>;
  // Whether the folder is there and not in the trash.
  hasFolder(folderId: string): Promise<boolean>;
  // Every file in the folder that is not in the trash.
  list(folderId: string): Promise<DriveFile[]>;
  file(fileId: string): Promise<DriveFile>;
  download(fileId: string): Promise<Buffer>;
  trash(fileId: string): Promise<void>;
  // Bytes used in the owner's Drive, and its limit (null: none).
  space(): Promise<{ usedBytes: number; limitBytes: number | null }>;
  // Resumable, then checked against Drive's size and checksums (§9.3).
  upload(upload: DriveUpload): Promise<DriveFile>;
}

const createFolder = async (
  s: DriveSender,
  folder: { name: string; description: string },
): Promise<string> => {
  const body = JSON.stringify({ ...folder, mimeType: folderType });
  const init = { method: "POST", body, headers: jsonHeaders };
  return (await s.json(createdSchema, filesUrl("", { fields: "id" }), init)).id;
};

const hasFolder = async (s: DriveSender, folderId: string): Promise<boolean> => {
  const url = filesUrl(`/${validDriveId(folderId)}`, { fields: "mimeType,trashed" });
  const response = await s.send({ url, init: {}, ok: [200, 404] });
  if (response.status === 404) return false;
  const folder = parsedFromDrive(folderSchema, await jsonOf(response));
  return folder.mimeType === folderType && !folder.trashed;
};

// Drive may answer a list in several pages.
const list = async (s: DriveSender, folderId: string, pageToken?: string): Promise<DriveFile[]> => {
  const q = `'${validDriveId(folderId)}' in parents and trashed = false`;
  const query = { q, fields: `nextPageToken,files(${driveFileFields})`, pageSize: "1000" };
  const url = filesUrl("", pageToken ? { ...query, pageToken } : query);
  const { files, nextPageToken } = await s.json(driveListSchema, url);
  return nextPageToken ? [...files, ...(await list(s, folderId, nextPageToken))] : files;
};

const file = (s: DriveSender, fileId: string): Promise<DriveFile> =>
  s.json(driveFileSchema, filesUrl(`/${validDriveId(fileId)}`, { fields: driveFileFields }));

const download = async (s: DriveSender, fileId: string): Promise<Buffer> => {
  const url = filesUrl(`/${validDriveId(fileId)}`, { alt: "media" });
  return Buffer.from(await (await s.send({ url, init: {}, ok: [200] })).arrayBuffer());
};

// To the trash, never deleted: the trash keeps it 30 days, so a mistake is undone from Drive (§7).
const trash = async (s: DriveSender, fileId: string): Promise<void> => {
  const init = { method: "PATCH", body: JSON.stringify({ trashed: true }), headers: jsonHeaders };
  await s.send({ url: filesUrl(`/${validDriveId(fileId)}`, { fields: "id" }), init, ok: [200] });
};

const space = async (s: DriveSender): Promise<{ usedBytes: number; limitBytes: number | null }> => {
  const { storageQuota } = await s.json(quotaSchema, `${driveApi}/about?fields=storageQuota(usage,limit)`);
  return { usedBytes: storageQuota.usage, limitBytes: storageQuota.limit ?? null };
};

export const driveClient = (deps: DriveDeps & { token: string }): DriveClient => {
  const s = driveSender(deps, deps.token);
  return {
    createFolder: (folder) => createFolder(s, folder),
    hasFolder: (folderId) => hasFolder(s, folderId),
    list: (folderId) => list(s, folderId),
    file: (fileId) => file(s, fileId),
    download: (fileId) => download(s, fileId),
    trash: (fileId) => trash(s, fileId),
    space: () => space(s),
    upload: (upload) => uploadToDrive(s, { upload, file: (id) => file(s, id), trash: (id) => trash(s, id) }),
  };
};

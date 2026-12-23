// A resumable upload of Drive v3 (ADR-0048 §9.3; plan C7), in parts of the setting's MiB (a multiple of the 256 KiB
// Drive asks for; the probe used 8, §13). A part that fails is tried again by asking Google first how much it kept.
// Then Drive's size, md5Checksum and, when it reports it, sha256Checksum must be the file's: if not, the upload
// goes to the trash and fails.
import { createHash } from "node:crypto";
import * as v from "valibot";
import { DriveError } from "./driveError";
import type { DriveFile } from "./driveFile";
import { jsonHeaders, jsonOf, parsedFromDrive, validDriveId, type DriveSender } from "./driveSender";

const uploadUrl = "https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id";
// Where the session's address must point: the token goes with it.
const uploadPrefix = "https://www.googleapis.com/upload/drive/v3/files?";
const mebibyte = 1024 * 1024;

const createdSchema = v.object({ id: v.string() });

export interface DriveUpload {
  folderId: string;
  name: string;
  mimeType: string;
  bytes: Buffer;
  // Short strings Drive keeps with the file and lists (the copy's sha256, §4).
  appProperties?: Record<string, string>;
}

interface Uploading {
  upload: DriveUpload;
  file(fileId: string): Promise<DriveFile>;
  trash(fileId: string): Promise<void>;
}

const sessionOf = async (s: DriveSender, { folderId, name, mimeType, bytes, appProperties }: DriveUpload) => {
  const body = JSON.stringify({ name, mimeType, parents: [validDriveId(folderId)], appProperties });
  const headers = {
    ...jsonHeaders,
    "x-upload-content-type": mimeType,
    "x-upload-content-length": `${bytes.length}`,
  };
  const response = await s.send({ url: uploadUrl, init: { method: "POST", body, headers }, ok: [200] });
  const session = response.headers.get("location");
  if (!session?.startsWith(uploadPrefix)) throw new DriveError("driveRefused", response.status);
  return session;
};

// Past the last byte Google kept («bytes=0-N»), or from the start if it kept none.
const nextOffset = (range: string | null): number => (range ? Number(range.split("-")[1]) + 1 : 0);

const sendFrom = async (
  s: DriveSender,
  part: { session: string; bytes: Buffer; offset: number },
): Promise<string> => {
  const { session, bytes, offset } = part;
  const end = Math.min(offset + s.deps.settings.backupUploadPartMebibytes * mebibyte, bytes.length);
  const range = { "content-range": `bytes ${offset}-${end - 1}/${bytes.length}` };
  const init = { method: "PUT", headers: range, body: bytes.subarray(offset, end) };
  const retryInit = { method: "PUT", headers: { "content-range": `bytes */${bytes.length}` } };
  const response = await s.send({ url: session, init, retryInit, ok: [200, 201, 308] });
  if (response.status !== 308) return parsedFromDrive(createdSchema, await jsonOf(response)).id;
  return sendFrom(s, { ...part, offset: nextOffset(response.headers.get("range")) });
};

const hex = (algorithm: string, bytes: Buffer): string => createHash(algorithm).update(bytes).digest("hex");

const isSame = (remote: DriveFile, bytes: Buffer): boolean =>
  remote.size === bytes.length &&
  remote.md5Checksum === hex("md5", bytes) &&
  (remote.sha256Checksum === undefined || remote.sha256Checksum === hex("sha256", bytes));

export const uploadToDrive = async (
  s: DriveSender,
  { upload, file, trash }: Uploading,
): Promise<DriveFile> => {
  const session = await sessionOf(s, upload);
  const fileId = await sendFrom(s, { session, bytes: upload.bytes, offset: 0 });
  const remote = await file(fileId);
  if (isSame(remote, upload.bytes)) return remote;
  await trash(fileId);
  throw new DriveError("uploadChanged");
};

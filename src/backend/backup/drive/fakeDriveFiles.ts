// Tests only (plan C7): the files of the invented Drive v3 of driveFixtures, as the app's own project sees them with
// drive.file. Folders and files have the same metadata here; the client reads only what it asks for.
import { createHash } from "node:crypto";
import type { FakeDrive } from "./driveFixtures";

export interface FakeDriveFile {
  id: string;
  name: string;
  mimeType: string;
  parents: string[];
  description?: string;
  bytes: Buffer;
  appProperties: Record<string, string>;
  trashed: boolean;
}

type Metadata = Pick<FakeDriveFile, "name" | "mimeType" | "parents" | "appProperties">;

interface Session {
  metadata: Metadata;
  total: number;
  bytes: Buffer;
}

interface Fake {
  drive: FakeDrive;
  sessions: Map<string, Session>;
  // The last id given, so every id is new.
  count: number;
}

// Drive answers in pages of at most what was asked; this one, in pages of 2, so paging is always used.
const pageSize = 2;

export const reply = (status: number, body: unknown, headers: Record<string, string> = {}): Response =>
  new Response(Buffer.isBuffer(body) ? body : JSON.stringify(body), { status, headers });

export const driveRefusal = (status: number, reason: string): Response =>
  reply(status, { error: { code: status, errors: [{ reason }] } });

const hex = (algorithm: string, bytes: Buffer): string => createHash(algorithm).update(bytes).digest("hex");

const newId = (fake: Fake, prefix: string): string => `${prefix}-${(fake.count += 1)}`;

const add = (fake: Fake, file: Omit<FakeDriveFile, "id" | "trashed">): FakeDriveFile => {
  const added = { ...file, id: newId(fake, "archivo"), trashed: false };
  fake.drive.files.set(added.id, added);
  return added;
};

const metadataOf = (drive: FakeDrive, file: FakeDriveFile): object => ({
  id: file.id,
  name: file.name,
  mimeType: file.mimeType,
  trashed: file.trashed,
  parents: file.parents,
  size: String(file.bytes.length),
  md5Checksum: hex("md5", file.bytes),
  ...(drive.reportsSha256 && { sha256Checksum: hex("sha256", file.bytes) }),
  appProperties: file.appProperties,
});

const bodyOf = (init: RequestInit): Record<string, string> =>
  JSON.parse(String(init.body)) as Record<string, string>;

const createFolder = (fake: Fake, init: RequestInit): Response => {
  const { name, description, mimeType } = bodyOf(init) as Required<FakeDriveFile> & Record<string, string>;
  const folder = {
    name,
    description,
    mimeType,
    parents: ["raiz"],
    appProperties: {},
    bytes: Buffer.alloc(0),
  };
  return reply(200, { id: add(fake, folder).id });
};

// «name = …», of everything the app made, the newest first.
const named = ({ drive }: Fake, q: string, name: string): Response => {
  const isOfKind = ({ mimeType }: FakeDriveFile): boolean =>
    !q.includes("mimeType") || mimeType.endsWith("folder");
  const files = [...drive.files.values()].filter((file) => file.name === name && !file.trashed);
  return reply(200, {
    files: files
      .filter(isOfKind)
      .reverse()
      .map(({ id, parents }) => ({ id, parents })),
  });
};

const inFolder = ({ drive }: Fake, parent: string, url: URL): Response => {
  const found = [...drive.files.values()].filter((file) => file.parents.includes(parent) && !file.trashed);
  const start = Number(url.searchParams.get("pageToken") ?? 0);
  const next = start + pageSize < found.length ? String(start + pageSize) : undefined;
  const files = found.slice(start, start + pageSize).map((file) => metadataOf(drive, file));
  return reply(200, { files, nextPageToken: next });
};

const list = (fake: Fake, url: URL): Response => {
  const q = String(url.searchParams.get("q"));
  const name = /^name = '([^']+)'/.exec(q)?.[1];
  return name ? named(fake, q, name) : inFolder(fake, String(/'([\w-]+)' in parents/.exec(q)?.[1]), url);
};

const startUpload = (fake: Fake, init: RequestInit): Response => {
  if (fake.drive.full) return driveRefusal(403, "storageQuotaExceeded");
  const { name, mimeType, parents, appProperties = {} } = bodyOf(init) as unknown as Metadata;
  const total = Number(new Headers(init.headers).get("x-upload-content-length"));
  const id = newId(fake, "subida");
  fake.sessions.set(id, {
    metadata: { name, mimeType, parents, appProperties },
    total,
    bytes: Buffer.alloc(0),
  });
  return reply(200, {}, { location: `https://www.googleapis.com/upload/drive/v3/files?upload_id=${id}` });
};

const kept = (session: Session): Response =>
  reply(308, null, session.bytes.length > 0 ? { range: `bytes=0-${session.bytes.length - 1}` } : {});

// A part, or the question of how much Google kept («bytes */total»).
const putPart = (fake: Fake, url: URL, init: RequestInit): Response => {
  // Only the client's own sessions reach here.
  const session = fake.sessions.get(String(url.searchParams.get("upload_id"))) as Session;
  const from = /^bytes (\d+)-/.exec(String(new Headers(init.headers).get("content-range")))?.[1];
  if (from === undefined) return kept(session);
  session.bytes = Buffer.concat([session.bytes.subarray(0, Number(from)), Buffer.from(init.body as Buffer)]);
  if (session.bytes.length < session.total) return kept(session);
  const bytes = fake.drive.changesUploads ? Buffer.concat([session.bytes, Buffer.from("x")]) : session.bytes;
  return reply(200, { id: add(fake, { ...session.metadata, bytes }).id });
};

const oneFile = ({ drive }: Fake, url: URL, init: RequestInit): Response => {
  const file = drive.files.get(url.pathname.replace("/drive/v3/files/", ""));
  if (!file) return driveRefusal(404, "notFound");
  if (init.method === "PATCH") file.trashed = true;
  return url.searchParams.get("alt") === "media"
    ? reply(200, file.bytes)
    : reply(200, metadataOf(drive, file));
};

const usage = ({ drive }: Fake): Response => {
  const usedBytes = [...drive.files.values()].reduce((sum, file) => sum + file.bytes.length, 0);
  return reply(200, {
    storageQuota: { usage: String(usedBytes), ...(!drive.isUnlimited && { limit: "15000000000" }) },
  });
};

const routes: Record<string, (fake: Fake, url: URL, init: RequestInit) => Response> = {
  "POST /upload/drive/v3/files": (fake, _, init) => startUpload(fake, init),
  "PUT /upload/drive/v3/files": putPart,
  "GET /drive/v3/about": usage,
  "POST /drive/v3/files": (fake, _, init) => createFolder(fake, init),
  "GET /drive/v3/files": list,
};

export const fakeDriveFiles = (drive: FakeDrive): { answer(url: URL, init: RequestInit): Response } => {
  const fake: Fake = { drive, sessions: new Map(), count: 0 };
  return {
    answer: (url, init) => (routes[`${init.method ?? "GET"} ${url.pathname}`] ?? oneFile)(fake, url, init),
  };
};

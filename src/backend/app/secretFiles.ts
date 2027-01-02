// The services' secrets, one file each in data/secrets/ (RF-CF-16, ADR-0049 §3.2 and §3.6, ADR-0048 §3.3): out of
// the database, so never in a backup; folder 700, files 600, never through a link (S3 SRV-10). A write goes to a
// temporary name, is renamed and the folder synced, so a cut never leaves half a secret nor loses the rename
// (S3 SRV-9). The value is only ever returned to the caller: never logged, thrown nor answered.
import { randomUUID } from "node:crypto";
import { constants } from "node:fs";
import { chmod, lstat, mkdir, open, readdir, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";

// Each known secret, with the env variable it falls back to (§3.6: an old install's value keeps working until it is
// loaded from Administración); null when it only ever comes from the application.
const fallbackEnv = {
  // ADR-0048 §3.3, §16: one of each Google Drive of the copies (backup/drives.ts).
  "drive-token": null,
  "drive-token-2": null,
  "drive-token-3": null,
  "github-issues-token": "GITHUB_ISSUES_TOKEN",
  // ADR-0034 §1: the keys of the AI that may read the photos.
  "photo-gemini-key": null,
  "photo-claude-key": null,
  // ADR-0067 §9: the keys of the AI that writes the recipes of the suppliers' lists.
  "recipe-claude-key": null,
  "recipe-gemini-key": null,
  // ADR-0062 §2: the business Gmail, its project's secret and its permission to send.
  "mail-client-secret": null,
  "mail-token": null,
} as const;

export type SecretName = keyof typeof fallbackEnv;

// What a file holds, and when it was written («Cargada el <fecha>»).
export interface SecretFile {
  value: string;
  writtenAt: Date;
}

// data/secrets/, next to the stored files of data/files/ (the folder the container mounts).
export const secretsDirOf = (filesDir: string): string => join(dirname(filesDir), "secrets");

// The name may come from a request: one outside the list never becomes a path.
const pathOf = (dir: string, name: SecretName): string => {
  if (!Object.hasOwn(fallbackEnv, name)) throw new Error(`Not a known secret: ${name}.`);
  return join(dir, name);
};

const codeOf = (error: unknown): string | undefined => (error as NodeJS.ErrnoException).code;

// S3 SRV-10: whether the folder is there; a link or anything but a folder is refused, never followed.
const isFolderThere = async (dir: string): Promise<boolean> => {
  const found = await lstat(dir).catch((error: unknown) => {
    if (codeOf(error) === "ENOENT") return null;
    throw error;
  });
  if (found && !found.isDirectory()) throw new Error("The secrets folder is not a plain folder.");
  return found !== null;
};

// S3 SRV-9: a rename or a removal is only lasting once the folder itself is on disk.
const syncFolder = async (dir: string): Promise<void> => {
  const folder = await open(dir, "r");
  await folder.sync().finally(() => folder.close());
};

const writeTemporary = async (path: string, value: string): Promise<void> => {
  const file = await open(path, "wx", 0o600);
  try {
    await file.chmod(0o600);
    await file.writeFile(value, "utf8");
    await file.sync();
  } finally {
    await file.close();
  }
};

export const writeSecret = async (dir: string, name: SecretName, value: string): Promise<void> => {
  const path = pathOf(dir, name);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  await isFolderThere(dir);
  await chmod(dir, 0o700);
  const temporary = join(dir, `.${name}.${randomUUID()}.tmp`);
  try {
    await writeTemporary(temporary, value);
    await rename(temporary, path);
    await syncFolder(dir);
  } finally {
    await rm(temporary, { force: true });
  }
};

// S3 SRV-10: opened without following a link; anything but a plain file is refused. No file, or an empty one, is no
// secret (S3 SRV-8: the screen and every use read it the same way).
const fileOf = async (path: string): Promise<SecretFile | undefined> => {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW).catch((error: unknown) => {
    if (codeOf(error) === "ENOENT") return null;
    throw new Error("A secret file cannot be opened: it may be a link.");
  });
  if (!file) return undefined;
  try {
    const found = await file.stat();
    if (!found.isFile()) throw new Error("A secret is not a plain file.");
    const value = await file.readFile("utf8");
    return value === "" ? undefined : { value, writtenAt: found.mtime };
  } finally {
    await file.close();
  }
};

export const secretFile = async (dir: string, name: SecretName): Promise<SecretFile | undefined> => {
  const path = pathOf(dir, name);
  return (await isFolderThere(dir)) ? fileOf(path) : undefined;
};

// S3 SRV-12: a value no form lets in (a file written by hand) would end up in an error of the request's headers.
const visible = /^[\x21-\x7e]+$/;

const fromEnv = (name: SecretName, env: Record<string, string | undefined>): string | undefined => {
  const variable = fallbackEnv[name];
  return (variable && env[variable]?.trim()) || undefined;
};

// The file first and, when there is none, env; neither (or blank), no secret.
export const readSecret = async (
  dir: string,
  name: SecretName,
  env: Record<string, string | undefined>,
): Promise<string | undefined> => {
  const fromFile = await secretFile(dir, name);
  if (!fromFile) return fromEnv(name, env);
  if (!visible.test(fromFile.value)) throw new Error(`The secret ${name} is not readable.`);
  return fromFile.value;
};

// Deleting one already gone is fine (a retried action); the env fallback, if any, stays: only SSH changes env.
export const deleteSecret = async (dir: string, name: SecretName): Promise<void> => {
  const path = pathOf(dir, name);
  if (!(await isFolderThere(dir))) return;
  await rm(path, { force: true });
  await syncFolder(dir);
};

// S3 SRV-9: at start, what a write cut by a stop left behind (its temporary, with the value inside) goes.
export const forgetCutWrites = async (dir: string): Promise<void> => {
  if (!(await isFolderThere(dir))) return;
  const cut = (await readdir(dir)).filter((name) => name.startsWith(".") && name.endsWith(".tmp"));
  for (const name of cut) await rm(join(dir, name), { force: true });
};

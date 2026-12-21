// The services' secrets, one file each in data/secrets/ (RF-CF-16, ADR-0049 §3.2 and §3.6, ADR-0048 §3.3): out of
// the database, so never in a backup; folder 700, files 600. A write goes to a temporary name and is renamed, so a
// cut never leaves half a secret. The value is only ever returned to the caller: never logged, thrown nor answered.
import { randomUUID } from "node:crypto";
import { chmod, mkdir, open, readFile, rename, rm } from "node:fs/promises";
import { dirname, join } from "node:path";

// Each known secret, with the env variable it falls back to (§3.6: an old install's value keeps working until it is
// loaded from Administración); null when it only ever comes from the application.
const fallbackEnv = {
  "drive-token": null,
  "github-issues-token": "GITHUB_ISSUES_TOKEN",
} as const;

export type SecretName = keyof typeof fallbackEnv;

// data/secrets/, next to the stored files of data/files/ (the folder the container mounts).
export const secretsDirOf = (filesDir: string): string => join(dirname(filesDir), "secrets");

// The name may come from a request: one outside the list never becomes a path.
const pathOf = (dir: string, name: SecretName): string => {
  if (!Object.hasOwn(fallbackEnv, name)) throw new Error(`Not a known secret: ${name}.`);
  return join(dir, name);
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
  await chmod(dir, 0o700);
  const temporary = join(dir, `.${name}.${randomUUID()}.tmp`);
  try {
    await writeTemporary(temporary, value);
    await rename(temporary, path);
  } finally {
    await rm(temporary, { force: true });
  }
};

const fileValue = (path: string): Promise<string | undefined> =>
  readFile(path, "utf8").catch((error: unknown) => {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  });

// The file first and, when there is none, env; neither (or blank), no secret.
export const readSecret = async (
  dir: string,
  name: SecretName,
  env: Record<string, string | undefined>,
): Promise<string | undefined> => {
  const fromFile = await fileValue(pathOf(dir, name));
  if (fromFile) return fromFile;
  const variable = fallbackEnv[name];
  return (variable && env[variable]?.trim()) || undefined;
};

// Deleting one already gone is fine (a retried action); the env fallback, if any, stays: only SSH changes env.
export const deleteSecret = async (dir: string, name: SecretName): Promise<void> => {
  await rm(pathOf(dir, name), { force: true });
};

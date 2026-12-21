// The services' secrets folder (RF-CF-16, ADR-0049 §3.2 and §3.6, ADR-0048 §3.3).
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { deleteSecret, readSecret, type SecretName, secretsDirOf, writeSecret } from "./secretFiles";

const token = "token-inventado-1234";
const other = "token-inventado-5678";
let dir: string;

beforeEach(() => {
  dir = join(mkdtempSync(join(tmpdir(), "secrets-test-")), "data", "secrets");
});

afterEach(() => {
  vi.restoreAllMocks();
});

const modeOf = (path: string): number => statSync(path).mode & 0o777;

describe("data/secrets/ (ADR-0049 §3.2)", () => {
  it("lives next to the stored files, in data/", () => {
    expect(secretsDirOf(join("data", "files"))).toBe(join("data", "secrets"));
  });

  it("reads back what it wrote, and a replacement wins", async () => {
    await writeSecret(dir, "github-issues-token", token);
    expect(await readSecret(dir, "github-issues-token", {})).toBe(token);
    await writeSecret(dir, "github-issues-token", other);
    expect(await readSecret(dir, "github-issues-token", {})).toBe(other);
    expect(await readSecret(dir, "drive-token", {})).toBeUndefined();
  });

  it("keeps the folder at 700 and each file at 600, also a folder made wider by hand", async () => {
    await writeSecret(dir, "drive-token", token);
    expect(modeOf(dir)).toBe(0o700);
    expect(modeOf(join(dir, "drive-token"))).toBe(0o600);
    chmodSync(dir, 0o755);
    await writeSecret(dir, "drive-token", other);
    expect(modeOf(dir)).toBe(0o700);
    expect(modeOf(join(dir, "drive-token"))).toBe(0o600);
  });

  it("never leaves half a secret: a failed rename keeps nothing new, a dead write's leftover is not read", async () => {
    mkdirSync(join(dir, "github-issues-token", "in-the-way"), { recursive: true });
    const failed = await writeSecret(dir, "github-issues-token", token).catch((error: unknown) => error);
    expect(failed).toBeInstanceOf(Error);
    expect(String((failed as Error).message)).not.toContain(token);
    expect(readdirSync(dir)).toEqual(["github-issues-token"]);
    await expect(readSecret(dir, "github-issues-token", {})).rejects.toThrow();

    writeFileSync(join(dir, ".drive-token.cut.tmp"), token.slice(0, 5), { mode: 0o600 });
    expect(await readSecret(dir, "drive-token", {})).toBeUndefined();
  });

  it("deletes a secret, and deleting one already gone is fine", async () => {
    await writeSecret(dir, "drive-token", token);
    await deleteSecret(dir, "drive-token");
    expect(existsSync(join(dir, "drive-token"))).toBe(false);
    expect(await readSecret(dir, "drive-token", {})).toBeUndefined();
    await deleteSecret(dir, "drive-token");
  });

  it("never writes, reads nor deletes a name outside the list", async () => {
    const unknown = "../env" as SecretName;
    await expect(writeSecret(dir, unknown, token)).rejects.toThrow("Not a known secret");
    await expect(readSecret(dir, unknown, {})).rejects.toThrow("Not a known secret");
    await expect(deleteSecret(dir, unknown)).rejects.toThrow("Not a known secret");
    expect(existsSync(dir)).toBe(false);
  });

  it("never logs the value", async () => {
    const logs = (["log", "info", "warn", "error", "debug"] as const).map((level) =>
      vi.spyOn(console, level).mockImplementation(() => undefined),
    );
    await writeSecret(dir, "github-issues-token", token);
    await readSecret(dir, "github-issues-token", {});
    await deleteSecret(dir, "github-issues-token");
    await writeSecret(dir, "../x" as SecretName, token).catch(() => undefined);
    for (const log of logs) expect(JSON.stringify(log.mock.calls)).not.toContain(token);
  });
});

describe("the file over env (ADR-0049 §3.6)", () => {
  const env = { GITHUB_ISSUES_TOKEN: ` ${other} ` };

  it("uses env while there is no file, and the file once it is loaded", async () => {
    expect(await readSecret(dir, "github-issues-token", env)).toBe(other);
    await writeSecret(dir, "github-issues-token", token);
    expect(await readSecret(dir, "github-issues-token", env)).toBe(token);
  });

  it("goes back to env when the file is deleted", async () => {
    await writeSecret(dir, "github-issues-token", token);
    await deleteSecret(dir, "github-issues-token");
    expect(await readSecret(dir, "github-issues-token", env)).toBe(other);
  });

  it("without either, or with a blank env, there is no secret", async () => {
    expect(await readSecret(dir, "github-issues-token", {})).toBeUndefined();
    expect(await readSecret(dir, "github-issues-token", { GITHUB_ISSUES_TOKEN: "  " })).toBeUndefined();
  });

  it("the Drive token has no env: it only comes from connecting (ADR-0048 §3.3)", async () => {
    expect(await readSecret(dir, "drive-token", { ...env, DRIVE_TOKEN: token })).toBeUndefined();
  });
});

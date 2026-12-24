// What data/secrets/ never takes as a secret (RF-CF-16, ADR-0049 §3.2, S3 SRV-8, SRV-9, SRV-10, SRV-12): an empty file,
// a link, a file with what no secret has, and the temporary of a write cut by a stop.
import {
  chmodSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeEach, describe, expect, it } from "vitest";
import { deleteSecret, forgetCutWrites, readSecret, secretFile, writeSecret } from "./secretFiles";

const token = "token-inventado-1234";
const other = "token-inventado-5678";
let dir: string;

beforeEach(() => {
  dir = join(mkdtempSync(join(tmpdir(), "secrets-test-")), "data", "secrets");
});

describe("what is not a plain secret (ADR-0049 §3.2, RF-CF-16)", () => {
  const env = { GITHUB_ISSUES_TOKEN: other };

  it("S3 SRV-8: an empty file is no secret, for the screen and for every use alike: env is the one used", async () => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "github-issues-token"), "");
    expect(await secretFile(dir, "github-issues-token")).toBeUndefined();
    expect(await readSecret(dir, "github-issues-token", env)).toBe(other);
  });

  it("S3 SRV-8: the screen's date is the file's own", async () => {
    await writeSecret(dir, "github-issues-token", token);
    const found = await secretFile(dir, "github-issues-token");
    expect(found).toEqual({ value: token, writtenAt: statSync(join(dir, "github-issues-token")).mtime });
  });

  it("S3 SRV-10: a secret that is a link is never followed: reading it fails without the value", async () => {
    mkdirSync(dir, { recursive: true });
    const outside = join(dir, "..", "outside");
    writeFileSync(outside, token);
    symlinkSync(outside, join(dir, "github-issues-token"));
    const failed = await readSecret(dir, "github-issues-token", env).catch((error: unknown) => error);
    expect(String(failed)).toContain("cannot be opened");
    expect(String(failed)).not.toContain(token);
  });

  it("S3 SRV-10: a secrets folder that is a link is never written, read nor emptied through", async () => {
    const elsewhere = join(dir, "..", "elsewhere");
    mkdirSync(elsewhere, { recursive: true, mode: 0o755 });
    chmodSync(elsewhere, 0o755);
    writeFileSync(join(elsewhere, "github-issues-token"), other);
    symlinkSync(elsewhere, dir);
    await expect(writeSecret(dir, "github-issues-token", token)).rejects.toThrow("not a plain folder");
    await expect(readSecret(dir, "github-issues-token", {})).rejects.toThrow("not a plain folder");
    await expect(deleteSecret(dir, "github-issues-token")).rejects.toThrow("not a plain folder");
    expect([
      statSync(elsewhere).mode & 0o777,
      readFileSync(join(elsewhere, "github-issues-token"), "utf8"),
    ]).toEqual([0o755, other]);
    expect(lstatSync(dir).isSymbolicLink()).toBe(true);
  });

  it("S3 SRV-10: a folder that cannot be looked at fails, never reads as missing", async () => {
    const data = join(dir, "..");
    mkdirSync(join(data, ".."), { recursive: true });
    writeFileSync(data, "not a folder");
    await expect(readSecret(dir, "github-issues-token", env)).rejects.toThrow("ENOTDIR");
  });

  it("S3 SRV-12: a file with what no secret has (written by hand) fails, and the error never carries it", async () => {
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "github-issues-token"), `${token}\u0000x`);
    const failed = await readSecret(dir, "github-issues-token", env).catch((error: unknown) => error);
    expect(String(failed)).toContain("not readable");
    expect(String(failed)).not.toContain(token);
  });
});

describe("a write cut by a stop (ADR-0049 §3.2, S3 SRV-9)", () => {
  it("S3 SRV-9: its temporary, with the value inside, goes at start; the secrets stay", async () => {
    await writeSecret(dir, "github-issues-token", token);
    writeFileSync(join(dir, ".github-issues-token.cut.tmp"), other, { mode: 0o600 });
    await forgetCutWrites(dir);
    expect(readdirSync(dir)).toEqual(["github-issues-token"]);
    await forgetCutWrites(join(dir, "never-made"));
  });
});

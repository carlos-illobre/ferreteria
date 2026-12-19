// Tests of tools/ci/image-sha.mjs (ADR-0041 §6) with node:test: deploy.yml publishes the downloaded image only if
// its SHA-256 is the single value the build job logged on a line of its own; build output, a second value or none
// refuse. Run: node --test tools/ci/image-sha.test.mjs (pnpm checks).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, describe, test } from "node:test";
import { fileSha, loggedSha } from "./image-sha.mjs";

const a = "a".repeat(64);
const b = "b".repeat(64);
const at = (text) => `2026-12-19T21:17:30.1234567Z ${text}`;

describe("loggedSha", () => {
  test("the value on a line of its own, after the timestamp", () => {
    assert.equal(loggedSha([at("Run sum=$(sha256sum imagen.tar)"), at(`imagen-sha256=${a}`)].join("\n")), a);
    assert.equal(loggedSha(`${at(`imagen-sha256=${a}`)}\r\n`), a);
  });

  test("the same value twice still counts", () => {
    assert.equal(loggedSha([at(`imagen-sha256=${a}`), at(`imagen-sha256=${a}`)].join("\n")), a);
  });

  test("two different values or none refuse", () => {
    assert.equal(loggedSha([at(`imagen-sha256=${a}`), at(`imagen-sha256=${b}`)].join("\n")), null);
    assert.equal(loggedSha(at("nothing here")), null);
    assert.equal(loggedSha(""), null);
  });

  test("build output, text around it, no timestamp or a short value do not count", () => {
    for (const text of [
      at(`#7 0.3 imagen-sha256=${b}`),
      at(`echo imagen-sha256=${b}`),
      at(`imagen-sha256=${b} extra`),
      `imagen-sha256=${b}`,
      at(`imagen-sha256=${b.slice(1)}`),
    ])
      assert.equal(loggedSha([text, at(`imagen-sha256=${a}`)].join("\n")), a, text);
  });
});

describe("the command", () => {
  const dir = mkdtempSync(join(tmpdir(), "image-sha-"));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "imagen.tar");
  writeFileSync(file, "the image");
  const run = (log) =>
    spawnSync(process.execPath, ["tools/ci/image-sha.mjs", file], { input: log, encoding: "utf8" });

  test("the logged archive passes", () => {
    assert.equal(run(at(`imagen-sha256=${fileSha(file)}`)).status, 0);
  });

  test("another archive, or a log without the value, fails", () => {
    assert.equal(run(at(`imagen-sha256=${a}`)).status, 1);
    assert.equal(run(at("nothing")).status, 1);
  });
});

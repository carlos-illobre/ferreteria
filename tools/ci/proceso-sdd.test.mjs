// Tests of tools/ci/proceso-sdd.mjs with node:test, on real git ranges in a throwaway repository: a pull request whose
// own commits change proceso-sdd/ is caught (an older tree over a newer main, as happened twice), one that only
// branched from an older main is not, nor one that changes anything else; a missing commit cannot tell. Run:
// node --test tools/ci/proceso-sdd.test.mjs (pnpm checks).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, test } from "node:test";
import { message, touched } from "./proceso-sdd.mjs";

describe("touched over git", () => {
  const dir = mkdtempSync(join(tmpdir(), "proceso-sdd-"));
  after(() => rmSync(dir, { recursive: true, force: true }));
  const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
  const git = (...args) =>
    execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], {
      cwd: dir,
      env,
      encoding: "utf8",
    }).trim();
  const write = (path, text = path) => {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  };
  const commit = (message) => {
    git("add", "-A");
    git("commit", "-q", "--allow-empty", "-m", message);
    return git("rev-parse", "HEAD");
  };

  git("init", "-q", "-b", "main");
  write("proceso-sdd/log.md", "entry 1\n");
  write("src/a.ts");
  const old = commit("old main");
  write("proceso-sdd/log.md", "entry 1\nentry 2\n");
  const main = commit("main: entry 2");
  git("checkout", "-q", "-b", "stale", old);
  write("src/b.ts");
  const stale = commit("a branch of the old main");
  git("checkout", "-q", "-b", "squashed", main);
  write("proceso-sdd/log.md", "entry 1\n");
  write("src/b.ts");
  const squashed = commit("the old tree over the new main");
  git("checkout", "-q", "-b", "code", main);
  write("src/c.ts");
  const code = commit("code only");

  test("an older tree over a newer main changes proceso-sdd/: caught by name", () => {
    assert.deepEqual(touched(main, squashed, dir), ["proceso-sdd/log.md"]);
  });

  test("a branch of an older main that never touched it, or one that changes anything else: nothing", () => {
    assert.deepEqual(touched(main, stale, dir), []);
    assert.deepEqual(touched(main, code, dir), []);
  });

  test("a missing commit or a SHA that is not one cannot tell", () => {
    assert.equal(touched(main, "f".repeat(40), dir), null);
    assert.equal(touched("abc", code, dir), null);
    assert.equal(touched(undefined, code, dir), null);
  });

  test("the message names the files and how to undo it", () => {
    assert.match(message(["proceso-sdd/log.md"]), /proceso-sdd\/log\.md/);
    assert.match(message(["proceso-sdd/log.md"]), /git checkout origin\/main -- proceso-sdd\//);
    assert.match(message(null), /No pude comparar/);
  });

  test("run as a script: exit 1 with the error, 0 when it is untouched", () => {
    const script = new URL("./proceso-sdd.mjs", import.meta.url).pathname;
    const run = (base, head) => {
      try {
        return {
          status: 0,
          out: execFileSync(process.execPath, [script, base, head], { cwd: dir, encoding: "utf8" }),
        };
      } catch (error) {
        return { status: error.status, out: error.stdout };
      }
    };
    assert.deepEqual(run(main, code), { status: 0, out: "" });
    const caught = run(main, squashed);
    assert.equal(caught.status, 1);
    assert.match(caught.out, /^::error title=proceso-sdd\/ cambiado::/);
  });
});

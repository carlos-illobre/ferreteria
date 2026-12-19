// Tests of tools/ci/changes.mjs (ADR-0041 §1 and §6) with node:test: the rules on paths, Docker's reading of
// .dockerignore, and real git ranges in a throwaway repository (renames, deletions, a missing base). Every doubt
// must answer true. Run: node --test tools/ci/changes.test.mjs (pnpm checks).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, describe, test } from "node:test";
import { changes, classify, inImageOf, isDocsOnly } from "./changes.mjs";

const dockerignore = readFileSync(new URL("../../.dockerignore", import.meta.url), "utf8");
const inImage = inImageOf(dockerignore);

describe("isDocsOnly", () => {
  test("Markdown outside the code folders and anything in proceso-sdd/ is documentation", () => {
    for (const path of [
      "README.md",
      "TERCEROS.md",
      "docs/adr/0032-x.md",
      "proceso-sdd/notes.txt",
      "proceso-sdd/a/b.bin",
    ])
      assert.equal(isDocsOnly(path), true, path);
    assert.equal(isDocsOnly(".claude/skills/x/SKILL.md"), true);
  });

  test("everything else is code, docs/ samples and Markdown in the code folders included", () => {
    for (const path of [
      "docs/analisis/muestras/Lista ERPA.xlsx",
      "docs/ux/referencias/login.webp",
      "src/CONVENTIONS.md",
      "tests/README.md",
      "tools/x.md",
      "deploy/README.md",
      "deploy/oracle/README.md",
      ".github/pull_request_template.md",
      "README.MD",
      "LICENSE",
      "package.json",
      ".claude/skills/x/kit.js",
      "proceso-sdd",
    ])
      assert.equal(isDocsOnly(path), false, path);
  });
});

describe("inImageOf with the repository's .dockerignore", () => {
  test("what the build uses enters", () => {
    for (const path of [
      "package.json",
      "pnpm-lock.yaml",
      "tsconfig.json",
      "tsconfig.backend.json",
      "vite.config.ts",
      "vite.backend.config.ts",
      "tools/build/compress.mjs",
      "tools/checks/files.mjs",
      "tools/vite/a/b.ts",
      "src/backend/main.ts",
      "src/CONVENTIONS.md",
    ])
      assert.equal(inImage(path), true, path);
  });

  test("tests, docs and the rest stay out", () => {
    for (const path of [
      "src/backend/main.test.ts",
      "src/frontend/x/y.test.tsx",
      "tools/checks/links.mjs",
      "tools/ci/changes.mjs",
      "tests/e2e/a.spec.ts",
      "docs/adr/0032-x.md",
      "deploy/switch.sh",
      "vitest.config.ts",
      "eslint.config.js",
      "README.md",
      ".dockerignore",
    ])
      assert.equal(inImage(path), false, path);
  });

  test("no documentation file of the repository enters the image", () => {
    const files = execFileSync("git", ["ls-files", "-z"], {
      cwd: new URL("../..", import.meta.url),
      encoding: "utf8",
    })
      .split("\0")
      .filter(Boolean);
    assert.deepEqual(
      files.filter((path) => isDocsOnly(path) && inImage(path)),
      [],
    );
  });
});

describe("Docker's reading of .dockerignore", () => {
  test("the last matching pattern wins, a folder decides for what is inside it", () => {
    const rules = inImageOf("# comment\n\n*\n!/a/\na/b/\n!a/b/keep.ts\n");
    assert.equal(rules("a/x/y.ts"), true);
    assert.equal(rules("a/b/y.ts"), false);
    assert.equal(rules("a/b/keep.ts"), true);
    assert.equal(rules("c.ts"), false);
  });

  test("* and ? stay within a folder, ** spans folders (none included)", () => {
    const rules = inImageOf("*.ts\n!ok?.ts\n**/*.spec.js\n");
    assert.equal(rules("x.ts"), false);
    assert.equal(rules("ok1.ts"), true);
    assert.equal(rules("d/x.ts"), true);
    assert.equal(rules("x.spec.js"), false);
    assert.equal(rules("d/e/x.spec.js"), false);
    assert.equal(rules("d/e/x.js"), true);
  });

  test("dots and other regular-expression characters are literal", () => {
    const rules = inImageOf("a.b\n(c)+\n");
    assert.equal(rules("a.b"), false);
    assert.equal(rules("axb"), true);
    assert.equal(rules("(c)+"), false);
    assert.equal(rules("cc"), true);
  });

  test("without .dockerignore everything enters; a pattern it cannot read throws", () => {
    assert.equal(inImageOf(null)("docs/x.md"), true);
    assert.throws(() => inImageOf("[ab].ts"));
    assert.throws(() => inImageOf("a\\*b"));
  });
});

describe("classify", () => {
  test("the cases of the review and the deploy", () => {
    assert.deepEqual(classify(["docs/a.md", "README.md", "proceso-sdd/x.md"], dockerignore), {
      code: false,
      image: false,
    });
    assert.deepEqual(classify(["docs/a.md", "src/backend/a.ts"], dockerignore), { code: true, image: true });
    assert.deepEqual(classify(["src/backend/a.test.ts", "tests/e2e/a.spec.ts"], dockerignore), {
      code: true,
      image: false,
    });
    assert.deepEqual(classify([], dockerignore), { code: false, image: false });
  });

  test("the files that define the build change the image", () => {
    for (const path of [
      "deploy/Dockerfile",
      ".dockerignore",
      ".github/workflows/imagen.yml",
      ".github/workflows/deploy.yml",
    ])
      assert.deepEqual(classify([path], dockerignore), { code: true, image: true }, path);
    assert.deepEqual(classify([".github/workflows/revision.yml"], dockerignore), {
      code: true,
      image: false,
    });
  });
});

describe("changes over git", () => {
  const dir = mkdtempSync(join(tmpdir(), "changes-"));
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
  write(".dockerignore", dockerignore);
  write("src/backend/old.ts");
  write("docs/a.md");
  write("docs/b.md");
  const root = commit("root");
  write("docs/a.md", "changed");
  write("proceso-sdd/notes.md");
  const docs = commit("docs only");
  write("src/backend/new.ts");
  const code = commit("code");
  write("README.md");
  write("src/backend/new.ts", "changed");
  const mixed = commit("mixed");
  git("mv", "docs/b.md", "src/backend/b.ts");
  const renamedIn = commit("rename into src");
  git("mv", "src/backend/old.ts", "docs/old.md");
  const renamedOut = commit("rename out of src");
  git("rm", "-q", "src/backend/b.ts");
  const deleted = commit("delete from src");
  write("src/backend/x.test.ts");
  const testOnly = commit("test only");
  write(".dockerignore", `${dockerignore}docs/\n`);
  const ignoreChanged = commit("dockerignore");
  git("rm", "-q", ".dockerignore");
  const noIgnore = commit("no dockerignore");
  write("docs/c.md");
  const docsWithoutIgnore = commit("docs without dockerignore");

  const range = (base, head) => changes(base, head, dir);

  test("a docs-only, a code and a mixed commit", () => {
    assert.deepEqual(range(root, docs), { code: false, image: false });
    assert.deepEqual(range(docs, code), { code: true, image: true });
    assert.deepEqual(range(code, mixed), { code: true, image: true });
    assert.deepEqual(range(testOnly, testOnly), { code: false, image: false });
  });

  test("several commits since the last image add up", () => {
    assert.deepEqual(range(root, mixed), { code: true, image: true });
    assert.deepEqual(range(deleted, testOnly), { code: true, image: false });
  });

  test("renames and deletions count both sides", () => {
    assert.deepEqual(range(mixed, renamedIn), { code: true, image: true });
    assert.deepEqual(range(renamedIn, renamedOut), { code: true, image: true });
    assert.deepEqual(range(renamedOut, deleted), { code: true, image: true });
  });

  test(".dockerignore is read at head; without it everything is in the image", () => {
    assert.deepEqual(range(testOnly, ignoreChanged), { code: true, image: true });
    assert.deepEqual(range(noIgnore, docsWithoutIgnore), { code: false, image: true });
  });

  test("no usable base fails safe: none, all zeros (new branch), short, unknown (force-push)", () => {
    const safe = { code: true, image: true };
    for (const base of [undefined, "", "0".repeat(40), docs.slice(0, 7), "f".repeat(40), "-p", `${docs}x`])
      assert.deepEqual(range(base, docs), safe, String(base));
    assert.deepEqual(range(root, "e".repeat(40)), safe);
    assert.deepEqual(changes(root, docs, join(dir, "missing")), safe);
  });

  test("the command prints both answers, and fails safe on a bad argument", () => {
    const script = new URL("./changes.mjs", import.meta.url).pathname;
    const run = (...args) =>
      execFileSync(process.execPath, [script, ...args], { cwd: dir, encoding: "utf8" });
    assert.equal(run(root, docs), "code=false\nimage=false\n");
    assert.equal(run(docs, code), "code=true\nimage=true\n");
    assert.equal(run("", docs), "code=true\nimage=true\n");
    assert.equal(run(), "code=true\nimage=true\n");
  });
});

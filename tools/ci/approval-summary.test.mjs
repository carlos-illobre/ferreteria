// Tests of tools/ci/approval-summary.mjs (RNF-18) with node:test, on real git ranges in a throwaway repository: the page
// the owner reads before approving a version lists the titles of the merges, as text, and says whether the database
// changes, whether it is the first, the same or an older version. Run: node --test tools/ci/approval-summary.test.mjs
// (pnpm checks).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { plainText, summaryOf } from "./approval-summary.mjs";
import { tempFolder } from "../tempFolder.ts";

const dir = tempFolder();
const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1" };
const git = (...args) =>
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], {
    cwd: dir,
    env,
    encoding: "utf8",
  });
const head = () => git("rev-parse", "HEAD").trim();

// A pull request that writes that file, merged as GitHub does.
const merge = (number, title, path) => {
  git("checkout", "-q", "-b", `pr-${number}`);
  mkdirSync(dirname(join(dir, path)), { recursive: true });
  writeFileSync(join(dir, path), "x");
  git("add", "-A");
  git("commit", "-q", "-m", "a step of the branch");
  git("checkout", "-q", "main");
  git("merge", "-q", "--no-ff", "-m", `Merge pull request #${number} from o/b\n\n${title}`, `pr-${number}`);
  return head();
};

git("init", "-q", "-b", "main");
mkdirSync(join(dir, "src/shared"), { recursive: true });
writeFileSync(join(dir, "src/shared/app-version.ts"), "export const majorVersion = 1;\n");
git("add", "-A");
git("commit", "-q", "-m", "first");
const first = head();
const second = merge(1, "Vender por <b>metros</b>", "src/a.ts");
const third = merge(2, "La caja se abre sola", "src/backend/db/migrations/0002-box.ts");
git("commit", "-q", "--allow-empty", "-m", "docs(bitacora): una entrada");
const fourth = head();

const said = (from, to) => summaryOf({ from, to, git });

describe("summaryOf", () => {
  test("the titles of the merges, newest first, without the steps of each branch nor the commits straight to main", () => {
    const text = said(first, fourth);
    assert.match(text, /Versión v1\.4 para producción/);
    assert.match(text, /tiene aprobada la v1\.1/);
    assert.deepEqual(text.match(/^- .*$/gm), [
      "- La caja se abre sola (#2)",
      "- Vender por &#60;b&#62;metros&#60;/b&#62; (#1)",
    ]);
  });

  test("whether the database changes: what going back would lose (ADR-0041 §4)", () => {
    assert.match(said(first, second), /No cambia la base de datos/);
    assert.match(said(second, third), /\*\*Cambia la base de datos\.\*\*/);
  });

  test("nothing but commits straight to main", () =>
    assert.match(said(third, fourth), /Cambios internos, sin nada nuevo a la vista/));

  test("the first one, the same one and an older one", () => {
    assert.match(said("", second), /Es la primera versión/);
    assert.match(said(second, second), /no cambia nada/);
    assert.match(said(third, first), /Es más vieja que la aprobada/);
  });
});

test("a title never becomes Markdown nor HTML, nor breaks the line", () =>
  assert.equal(plainText("a\n[x](http://y) `z`"), "a &#91;x&#93;&#40;http://y&#41; &#96;z&#96;"));

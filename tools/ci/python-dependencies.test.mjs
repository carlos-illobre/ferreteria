// Tests of tools/ci/python-dependencies.mjs (ADR-0067 §5) with node:test and a fake package index. Run: node --test
// tools/ci/python-dependencies.test.mjs (pnpm checks).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { advisoriesOf, pythonDependencies } from "./python-dependencies.mjs";

const hash = `--hash=sha256:${"a".repeat(64)}`;

test("each line, with its exact version and its hash; without them, it fails", () => {
  assert.deepEqual(pythonDependencies(`# Note\none==1.2.3 ${hash}\n\n`), [{ name: "one", version: "1.2.3" }]);
  for (const line of ["one", "one==1.2.3", `one>=1.2.3 ${hash}`])
    assert.throws(() => pythonDependencies(line), /Sin versión exacta/);
});

test("every one of this project is so", () => {
  const list = new URL("../../src/backend/lists/otherReader/requirements.txt", import.meta.url);
  const names = pythonDependencies(readFileSync(list, "utf8")).map(({ name }) => name);
  assert.deepEqual(names, ["openpyxl", "et-xmlfile", "xlrd", "defusedxml"]);
});

test("an advisory counts, a withdrawn one does not, and without an answer it fails", async () => {
  const index = (vulnerabilities, status = 200) => ({
    get: async () => ({ ok: status === 200, status, json: async () => ({ vulnerabilities }) }),
  });
  const one = [{ name: "one", version: "1.2.3" }];
  const some = [
    { id: "PYSEC-1", link: "https://example.com/1", withdrawn: null },
    { id: "PYSEC-2", link: "https://example.com/2", withdrawn: "2026-01-01" },
  ];
  assert.deepEqual(await advisoriesOf(one, index(some).get), ["one 1.2.3: PYSEC-1 (https://example.com/1)"]);
  assert.deepEqual(await advisoriesOf(one, index([]).get), []);
  await assert.rejects(advisoriesOf(one, index([], 503).get), /503/);
});

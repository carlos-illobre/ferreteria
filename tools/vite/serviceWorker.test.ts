// Tests of tools/vite/serviceWorker.ts with node:test (ADR-0036 §6, S11 NEW-21): what the build writes into the service
// worker: each file's hash and type, the headers of the page, and a cache name that changes with any of them. Run:
// node --test tools/vite/serviceWorker.test.ts (pnpm checks).
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildList } from "./serviceWorker.ts";

const page = { name: "index.html", content: "<!doctype html>" };
const code = { name: "assets/index-Ab12Cd34.js", content: "let a = 1;" };

test("ADR-0036 §6: each file goes with its hash and its type", () => {
  const { files } = buildList([page, code]);
  const sum = createHash("sha256").update(code.content).digest("base64");
  assert.deepEqual(files[code.name], [`sha256-${sum}`, "text/javascript; charset=utf-8"]);
  assert.deepEqual(Object.keys(files), [page.name, code.name]);
});

test("ADR-0036 §2: the cache has another name when any file changes", () => {
  const { cache } = buildList([page, code]);
  assert.match(cache, /^checked-[0-9a-f]{12}$/);
  assert.equal(buildList([page, code]).cache, cache);
  assert.notEqual(buildList([page, { ...code, content: "let a = 2;" }]).cache, cache);
});

test("ADR-0036 §6: a file of a type it does not know stops the build", () => {
  assert.throws(() => buildList([{ name: "assets/a.xyz", content: "" }]), /a\.xyz/);
});

test("ADR-0036 §6: what draws a PDF is not kept on every device", () => {
  const apart = ["assets/pdf-Ab1_2-d.js", "assets/pdf.worker-Ab12Cd34.js", "assets/receipt-Ab12.pdf"];
  const { files } = buildList([page, ...apart.map((name) => ({ name, content: "" }))]);
  assert.deepEqual(Object.keys(files), [page.name]);
});

test("ADR-0063: nothing of the page an employee opens their receipt with is kept", () => {
  const apart = ["recibo.html", "assets/recibo-Ab1_2-d.js", "assets/recibo-Ab12Cd34.css"];
  const { files } = buildList([page, ...apart.map((name) => ({ name, content: "" }))]);
  assert.deepEqual(Object.keys(files), [page.name]);
});

test("ADR-0036 §6: a page from the cache has the site's own headers", () => {
  const site = readFileSync(new URL("../../deploy/site.caddy", import.meta.url), "utf8");
  for (const [name, value] of Object.entries(buildList([page]).pageHeaders))
    // «?»: the ones a page may bring stricter (ADR-0063 §5).
    assert.ok(
      [`\t\t${name}`, `\t\t?${name}`].some((said) => site.includes(`${said} "${value}"\n`)),
      name,
    );
});

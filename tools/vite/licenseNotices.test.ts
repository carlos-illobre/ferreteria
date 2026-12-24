// Tests of tools/vite/licenseNotices.ts with node:test (S6 DEP-4): the packages a build bundles, by their folder in
// node_modules (pnpm's too), and the ones LICENSES.txt does not name in its list; the kit's own notices are in it. Run: node --test
// tools/vite/licenseNotices.test.ts (pnpm checks).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { bundledPackages, missingNotices } from "./licenseNotices.ts";

const notices = readFileSync(new URL("../../src/frontend/public/LICENSES.txt", import.meta.url), "utf8");

describe("bundledPackages", () => {
  test("names each package once, scoped or not, from pnpm's folders and plain ones; the app's own files are none", () => {
    assert.deepEqual(
      bundledPackages([
        "/repo/node_modules/.pnpm/valibot@1.6.0_typescript@6.0.3/node_modules/valibot/dist/index.js",
        "/repo/node_modules/.pnpm/@preact+signals@2.12.0/node_modules/@preact/signals/dist/signals.mjs",
        "/repo/node_modules/preact/hooks/dist/hooks.module.js",
        "/repo/node_modules/preact/dist/preact.module.js",
        "/repo/src/frontend/main.tsx",
        "\0vite/modulepreload-polyfill.js",
      ]),
      ["@preact/signals", "preact", "valibot"],
    );
  });
});

describe("the kit's THIRD-PARTY.md", () => {
  test("ADR-0055 §4: its notices, and the fonts' whole license, are the ones served with the app", () => {
    const kit = new URL("../../src/modules/ui-kit/", import.meta.url);
    const texts = [
      ...readFileSync(new URL("THIRD-PARTY.md", kit), "utf8").matchAll(/^```text\n(.*?)\n```$/gms),
    ].map(([, text]) => text ?? "");
    const license = readFileSync(new URL("client/theme/fonts/OFL.txt", kit), "utf8").trim();
    assert.equal(texts.length, 2);
    assert.deepEqual(
      [...texts, license].filter((text) => !notices.includes(text)),
      [],
    );
  });
});

describe("missingNotices", () => {
  test("S6 DEP-4: every package the browser build bundles today has its notice", () => {
    const bundled = [
      "@preact/signals",
      "@preact/signals-core",
      "@simplewebauthn/browser",
      "barcode-detector",
      "modern-screenshot",
      "preact",
      "preact-iso",
      "preact-render-to-string",
      "saxen",
      "uqr",
      "valibot",
      "zxing-wasm",
    ];
    assert.deepEqual(missingNotices(bundled, notices), []);
  });

  test("S6 DEP-4: a package outside the list, or only named inside another's text, is missing", () => {
    const text =
      "Intro\n\n- preact (MIT)\n- @preact/signals and @preact/signals-core (MIT)\n\n=====\n\nvalibot is used by...\n";
    assert.deepEqual(missingNotices(["preact", "@preact/signals-core", "valibot", "preact-iso"], text), [
      "preact-iso",
      "valibot",
    ]);
  });
});

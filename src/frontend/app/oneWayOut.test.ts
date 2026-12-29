// RNF-29 CU-01 (S11 UI-2): whoever signs out does it through app/useLeave.ts, which forgets what the device kept, tells the
// other tabs and sends what waited for its «Deshacer». A button that ended the session on the server by itself would
// leave the sale and the catalog with its costs in the browser: this test names the file that does.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Read from the disk: an import would give the mocks in place of each api.ts (tools/vite/mocksMode.ts).
const root = new URL("..", import.meta.url);
const files = readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter((file) => /\.tsx?$/.test(file) && !file.endsWith(".test.ts"))
  .map((file) => ({ file, text: readFileSync(new URL(file, root), "utf8") }));

const naming = (words: RegExp): string[] =>
  files
    .filter(({ text }) => words.test(text))
    .map(({ file }) => file)
    .sort();

describe("the only way out", () => {
  it("S11 UI-2 RNF-29: one request ends the session, one place sends it, and one «Salir» asks for it", () => {
    expect(naming(/["'`]\/api\/login\/signOut/)).toEqual(["features/login/api.ts"]);
    expect(naming(/\bdeleteSession\b/)).toEqual([
      "app/accountNow.ts",
      "features/login/api.ts",
      "features/login/mocks/api.ts",
    ]);
    expect(naming(/\bsession\.signOut\b/)).toEqual(["app/useLeave.ts"]);
  });
});

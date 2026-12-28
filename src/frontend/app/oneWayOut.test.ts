// RNF-29 CU-01 (S11 UI-2): whoever signs out does it through app/useLeave.ts, which forgets what the device kept, tells the
// other tabs and sends what waited for its «Deshacer». A button that ended the session on the server by itself would
// leave the sale and the catalog with its costs in the browser: this test names the file that does.
import { describe, expect, it } from "vitest";

const files = import.meta.glob<string>(["../**/*.{ts,tsx}", "!../**/*.test.ts"], {
  query: "?raw",
  import: "default",
  eager: true,
});
const naming = (words: RegExp): string[] =>
  Object.keys(files)
    .filter((file) => words.test(files[file] ?? ""))
    .sort();

describe("the only way out", () => {
  it("S11 UI-2 RNF-29: one request ends the session, one place sends it, and one «Salir» asks for it", () => {
    expect(naming(/["'`]\/api\/login\/signOut/)).toEqual(["../features/login/api.ts"]);
    expect(naming(/\bdeleteSession\b/)).toEqual([
      "../features/login/api.ts",
      "../features/login/mocks/api.ts",
      "./session.ts",
    ]);
    expect(naming(/\bsession\.signOut\b/)).toEqual(["./useLeave.ts"]);
  });
});

// Tests of tools/checks/conflictMarkers.mjs with node:test: the three git conflict markers are found with their
// file and line, look-alikes are not, binary files and proceso-sdd/ are skipped.
// Run: node --test tools/checks/conflictMarkers.test.mjs (pnpm checks).
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { conflictMarkers, trackedFiles } from "./conflictMarkers.mjs";

describe("conflictMarkers", () => {
  test("names the file and line of each of the three markers", () => {
    const text = "a\n<<<<<<< HEAD\nours\n=======\ntheirs\n>>>>>>> origin/main\nb\n";
    assert.deepEqual(conflictMarkers("docs/x.md", text), [
      "docs/x.md:2: git conflict marker «<<<<<<< HEAD»",
      "docs/x.md:4: git conflict marker «=======»",
      "docs/x.md:6: git conflict marker «>>>>>>> origin/main»",
    ]);
  });

  test("finds markers in a file with CRLF line ends", () => {
    assert.deepEqual(conflictMarkers("w.txt", "x\r\n=======\r\ny"), [
      "w.txt:2: git conflict marker «=======»",
    ]);
  });

  test("ignores look-alikes: indented, longer, shorter or without the space", () => {
    const text = " <<<<<<< x\n========\n======\n<<<<<<<x\n>>>>>>>\nx =======\n";
    assert.deepEqual(conflictMarkers("ok.md", text), []);
  });

  test("skips binary files", () => {
    assert.deepEqual(conflictMarkers("a.png", "\0\n=======\n"), []);
  });
});

describe("trackedFiles", () => {
  test("splits git's NUL-separated list and leaves proceso-sdd/ out", () => {
    assert.deepEqual(trackedFiles("a.md\0proceso-sdd/b.md\0src/c.ts\0"), ["a.md", "src/c.ts"]);
  });
});

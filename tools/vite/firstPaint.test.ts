// S11 NEW-22: the built page waits for the app's script before painting (firstPaint.ts).
import assert from "node:assert/strict";
import { test } from "node:test";
import { holdFirstPaint } from "./firstPaint.ts";

test("S11 NEW-22: the first paint waits for the app's script, which sets the mode", () => {
  const built = '<head><script type="module" crossorigin src="/assets/index.js"></script></head>';
  assert.equal(
    holdFirstPaint(built),
    '<head><script type="module" blocking="render" crossorigin src="/assets/index.js"></script></head>',
  );
});

test("S11 NEW-22: a build without that script fails instead of losing it unseen", () => {
  assert.throws(() => holdFirstPaint("<head></head>"), /index\.html/);
});

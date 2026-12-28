import { expect, it } from "vitest";
import { holdFirstPaint } from "./firstPaint";

it("S11 NEW-22: the first paint waits for the app's script, which sets the mode", () => {
  const built = '<head><script type="module" crossorigin src="/assets/index.js"></script></head>';
  expect(holdFirstPaint(built)).toBe(
    '<head><script type="module" blocking="render" crossorigin src="/assets/index.js"></script></head>',
  );
});

it("S11 NEW-22: a build without that script fails instead of losing it unseen", () => {
  expect(() => holdFirstPaint("<head></head>")).toThrow("index.html");
});

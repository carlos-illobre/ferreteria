// The QR of the computer's code (RF-US-02, ADR-0031 §4): 29 × 29 modules like the approved drawing, highest error
// correction for the logo in its center, and the finder squares left to the fixed drawing.
import { encode } from "uqr";
import { expect, it } from "vitest";
import { qrPath } from "./qrPath";

const modulesOf = (path: string): string[] => path.match(/M\d+ \d+/g) ?? [];

it("RF-US-02: a 22-character code is a version 3 QR, drawn module by module without its finder squares", async () => {
  const code = "AbCdEfGhIjKlMnOpQrSt-_";
  const { data, version } = encode(code, { ecc: "H", minVersion: 3, maxVersion: 3, border: 0 });
  expect(version).toBe(3);
  const drawn = modulesOf(await qrPath(code));
  const dark = data.flatMap((row, y) => row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}`] : [])));
  const finders = ["M0 0", "M6 6", "M22 0", "M28 6", "M0 22", "M6 28"];
  expect(drawn.length).toBeGreaterThan(100);
  expect(drawn.every((module) => dark.includes(module))).toBe(true);
  expect(finders.filter((module) => drawn.includes(module))).toEqual([]);
  expect(dark.filter((module) => !drawn.includes(module)).length).toBe(3 * 33);
  expect(await qrPath(code)).toBe(await qrPath(code));
  expect(await qrPath("another-code-of-22-char")).not.toBe(await qrPath(code));
});

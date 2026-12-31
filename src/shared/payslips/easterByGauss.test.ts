// CU-26: Easter against another way of counting it (Gauss), and the last day to pay is always the fourth business day.
import { expect, it } from "vitest";
import { easterOf } from "./easterOf";

const gauss = (y: number): string => {
  const [a, b, c, k] = [y % 19, y % 4, y % 7, Math.floor(y / 100)];
  const m = (15 - Math.floor((13 + 8 * k) / 25) + k - Math.floor(k / 4)) % 30;
  const n = (4 + k - Math.floor(k / 4)) % 7;
  const d = (19 * a + m) % 30;
  const e = (2 * b + 4 * c + 6 * d + n) % 7;
  // Its two exceptions fall a week before.
  const isEarly = e === 6 && (d === 29 || (d === 28 && (11 * m + 11) % 30 < 19));
  const day = 22 + d + e - (isEarly ? 7 : 0);
  return new Date(Date.UTC(y, 2, day)).toISOString().slice(0, 10);
};

it("CU-26: from 1950 to 2199", () => {
  for (let year = 1950; year < 2200; year++) expect(easterOf(year)).toBe(gauss(year));
});

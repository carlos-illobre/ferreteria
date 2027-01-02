// RF-VE-13: the sale another screen asks Ventas del día to open, taken once; the day, which goes the same way: takeDayToShow.test.ts.
import { afterEach, expect, it, vi } from "vitest";
import { takeFromAddress } from "./takeFromAddress";

afterEach(() => vi.unstubAllGlobals());

it("takes only what it was asked for, and the address loses it", () => {
  const replaceState = vi.fn();
  vi.stubGlobal("window", { location: { href: "https://ejemplo.com/sales?day=2026-12-15&sale=s1" } });
  vi.stubGlobal("history", { state: null, replaceState });
  expect(takeFromAddress("sale")).toBe("s1");
  expect(String(replaceState.mock.calls[0]?.[2])).toBe("https://ejemplo.com/sales?day=2026-12-15");
});

// RF-SC-34: the day another screen asks Ventas del día to open, taken once.
import { afterEach, expect, it, vi } from "vitest";
import { takeDayToShow } from "./takeDayToShow";

afterEach(() => vi.unstubAllGlobals());

it.each([
  ["", null, 0],
  ["?day=2026-12-15", "2026-12-15", 1],
  ["?day=ayer", null, 1],
])("%j gives %j", (search, day, changes) => {
  const replaceState = vi.fn();
  vi.stubGlobal("window", { location: { href: `https://ejemplo.com/sales${search}` } });
  vi.stubGlobal("history", { state: null, replaceState });
  expect(takeDayToShow()).toBe(day);
  expect(replaceState).toHaveBeenCalledTimes(changes);
});

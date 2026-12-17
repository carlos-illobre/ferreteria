// When a sheet came in, as Planillas and Historial say it (CU-04), on the shop's clock (ADR-0023 §5).
import { describe, expect, it } from "vitest";
import { importedWhen } from "./importedWhen";

const now = new Date("2026-12-16T15:00:00.000Z");

describe("importedWhen", () => {
  it.each([
    ["CU-04: today, with the time in Argentina", "2026-12-16T12:12:00.000Z", "Hoy, 09:12"],
    ["CU-04: before today, the day", "2026-12-02T15:00:00.000Z", "02/12"],
    ["ADR-0023 §5: 00:30 in Argentina is still the 15th", "2026-12-16T02:30:00.000Z", "15/12"],
  ])("%s", (_, at, expected) => {
    expect(importedWhen(at, now)).toBe(expected);
  });
});

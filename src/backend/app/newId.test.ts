// Row ids made by the app (ADR-0022 §3): UUID v7, sortable by creation.
import { describe, expect, it } from "vitest";
import { newId } from "./newId";

describe("newId", () => {
  it("ADR-0022 §3: is a version 7 UUID that starts with the instant", () => {
    const id = newId(new Date("2026-12-16T15:00:00.000Z"));
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(Number.parseInt(id.replace("-", "").slice(0, 12), 16)).toBe(
      Date.parse("2026-12-16T15:00:00.000Z"),
    );
  });

  it("ADR-0022 §3: ids sort as text in the order they were made", () => {
    const earlier = newId(new Date("2026-12-16T15:00:00.000Z"));
    const later = newId(new Date("2026-12-16T15:00:00.001Z"));
    expect([later, earlier].sort()).toEqual([earlier, later]);
  });

  it("ADR-0022 §3: also the ones of the same millisecond, as thousands of a list are", () => {
    const now = new Date("2026-12-16T15:00:00.000Z");
    const made = Array.from({ length: 5000 }, () => newId(now));
    expect(made.toSorted()).toEqual(made);
    expect(new Set(made).size).toBe(5000);
  });
});

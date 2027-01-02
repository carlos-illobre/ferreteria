// What is seen and heard of a photo being read (RF-GE-09, ADR-0034 §9).
import { describe, expect, it } from "vitest";
import { linesText, liveSaid, liveText } from "./liveStage";

const words = { looking: "Mirando el remito…", one: "renglón", many: "renglones" };

describe("how the reading goes", () => {
  it("RF-GE-09: each document in its own words", () => {
    expect([1, 12].map((count) => linesText(count, words))).toEqual(["1 renglón", "12 renglones"]);
    expect(liveText({ kind: "reading", count: 12 }, words)).toBe("Leyendo… 12 renglones");
    expect(liveText({ kind: "looking" }, words)).toBe("Mirando el remito…");
    expect(liveText({ kind: "writing" }, words)).toBe("Leyendo…");
  });

  it("RF-GE-09: a screen reader hears the first and one of every five", () => {
    const said = [1, 2, 4, 5, 9, 10].map((count) => liveSaid({ kind: "reading", count }, words));
    expect([...new Set(said)]).toEqual(["Van 1 renglón", "Van 5 renglones", "Van 10 renglones"]);
  });
});

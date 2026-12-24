// RF-PN-03: an annotation is an open bracket with its text inside, as many lines as its box holds.
import { describe, expect, it } from "vitest";
import { annotationParts } from "./annotationParts";

const bounds = { x: 10, y: 20, width: 100, height: 40 };

describe("annotationParts (RF-PN-03)", () => {
  it("draws the bracket at the left and the text from the top left", () => {
    expect(annotationParts({ id: "N", text: "Revisar", bounds })).toEqual([
      { tag: "path", part: "bpmnNote", attrs: { d: "M25,20 L10,20 L10,60 L25,60" } },
      {
        tag: "text",
        part: "bpmnName",
        attrs: { x: 16, y: 33, "text-anchor": "start", "dominant-baseline": "central" },
        text: "Revisar",
      },
    ]);
  });

  it("keeps the lines its box holds, the last one ending in «…»", () => {
    const lines = annotationParts({ id: "N", text: "una nota bastante larga ".repeat(5), bounds }).slice(1);
    expect(lines).toHaveLength(2);
    expect(lines[1]?.text).toMatch(/…$/);
  });

  it("S6 UI-1 RF-PN-21: a box one pixel wide and very tall draws at most 40 lines, whatever its text", () => {
    const tall = { x: 0, y: 0, width: 1, height: 20_000 };
    const lines = annotationParts({ id: "N", text: "x ".repeat(500), bounds: tall }).slice(1);
    expect(lines.length).toBeLessThanOrEqual(40);
    expect(lines.at(-1)?.text).toMatch(/…$/);
  });

  it("S6 UI-1 RF-PN-21: 410 such notes are drawn in well under 200 ms, so a saved diagram never freezes the screen", () => {
    const tall = { x: 0, y: 0, width: 1, height: 20_000 };
    const note = { id: "N", text: "a ".repeat(500), bounds: tall };
    const began = process.cpuUsage();
    const parts = Array.from({ length: 410 }, () => annotationParts(note)).flat();
    const { user, system } = process.cpuUsage(began);
    expect((user + system) / 1000).toBeLessThan(200);
    expect(parts.length).toBeLessThan(410 * 42);
  });
});

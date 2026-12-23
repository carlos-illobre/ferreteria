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
});

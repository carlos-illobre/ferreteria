// RF-PN-03: an annotation is an open bracket with its text inside, as many lines as its box holds.
import { describe, expect, it, vi } from "vitest";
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

  it("S6 UI-1 RF-PN-21: a note reads only the words its 40 lines hold, however long its text, so a saved diagram never freezes the screen", () => {
    const tall = { x: 0, y: 0, width: 1, height: 20_000 };
    const wordsRead = (words: number): number => {
      const matchAll = String.prototype.matchAll;
      let read = 0;
      function* counted(this: string, pattern: RegExp): Generator<RegExpExecArray> {
        for (const found of matchAll.call(this, pattern)) {
          read += 1;
          yield found;
        }
      }
      const spy = vi
        .spyOn(String.prototype, "matchAll")
        .mockImplementation(counted as unknown as typeof String.prototype.matchAll);
      const parts = annotationParts({ id: "N", text: "a ".repeat(words), bounds: tall });
      spy.mockRestore();
      expect(parts.length).toBeLessThanOrEqual(41);
      return read;
    };
    const read = wordsRead(500);
    // 41 lines (one past the 40, to know it goes on) of at most 5 one-letter words in 10 letters, and the next word.
    expect(read).toBeLessThanOrEqual(41 * 5 + 1);
    expect(wordsRead(500_000)).toBe(read);
  });
});

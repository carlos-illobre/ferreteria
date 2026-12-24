// RF-PN-10, RF-PN-19: the downloaded image has the light colours on a white background, no script and no reference
// to another file, and its names are escaped text.
import { describe, expect, it } from "vitest";
import { testModel } from "../shared/modelFixtures";
import type { BpmnModel } from "../shared/types";
import { diagramImage, pngScale, pngScaleFor } from "./diagramImage";
import { pooledProcess } from "./editorFixtures";
import { rename } from "./rename";

const withScript = (): BpmnModel =>
  rename(pooledProcess(), "Task", '<script>alert("x")</script> & <img src=x>');

describe("diagramImage (RF-PN-10)", () => {
  it("is an SVG of the drawing with a margin, on a white background", () => {
    const { svg, width, height } = diagramImage(pooledProcess());
    expect(
      svg.startsWith(
        '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="340" viewBox="-20 -20 640 340">',
      ),
    ).toBe(true);
    expect(svg).toContain('<rect x="-20" y="-20" width="640" height="340" fill="#ffffff" />');
    expect([width, height]).toEqual([640, 340]);
    expect(pngScale).toBe(2);
  });

  it("draws every element with the light colours, whatever the screen's mode", () => {
    const { svg } = diagramImage(pooledProcess());
    expect(svg).toMatch(/<rect [^>]*rx="10" fill="#ffffff" stroke="#1f2328" stroke-width="2" \/>/);
    expect(svg).toMatch(/<circle [^>]*stroke-width="4" \/>/);
    expect(svg).toContain('stroke-dasharray="2 4"');
    expect(svg).toContain('fill="#f3f4f6"');
    expect(svg).toContain(">Mostrador</text>");
    expect(svg).not.toMatch(/var\(|class=/);
  });

  it("carries no script, no style and no reference to another file (RF-PN-19)", () => {
    const { svg } = diagramImage(withScript());
    expect(svg).not.toMatch(/<script|<img|<style|href|url\(|style=/i);
    expect(svg).toContain(">&lt;script&gt;alert</text>");
    expect(svg).toContain(">&gt; &amp; &lt;img</text>");
  });

  it("gives an empty drawing a blank image of its margin", () => {
    const { svg, width, height } = diagramImage(testModel([]));
    expect([width, height]).toEqual([40, 40]);
    expect(svg.split("\n")).toHaveLength(4);
  });

  it("S6 UI-6 RF-PN-10: the PNG is drawn smaller for a very large drawing, never past 4096 pixels a side nor 16 million", () => {
    expect(pngScaleFor(800, 600)).toBe(2);
    expect(pngScaleFor(100_000, 100)).toBeCloseTo(4096 / 100_000);
    const scale = pngScaleFor(16_080, 16_040);
    expect(16_080 * scale).toBeLessThanOrEqual(4096);
    expect(16_080 * scale * 16_040 * scale).toBeLessThanOrEqual(16_000_000);
    expect(pngScaleFor(3000, 3000) ** 2 * 9_000_000).toBeLessThanOrEqual(16_000_000);
  });
});

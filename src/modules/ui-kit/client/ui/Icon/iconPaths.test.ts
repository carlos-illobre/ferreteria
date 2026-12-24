// ADR-0013: the icons are Lucide 0.460's SVG children, copied in the same format, which Icon draws as they are (its
// own <svg> sets the 24 × 24 grid and the stroke). A new icon copied with anything else in it would not draw the same.
import { describe, expect, it } from "vitest";
import { iconPaths } from "./iconPaths";

const shapes = ["path", "circle", "line", "polygon", "polyline", "rect"];
const attributes = [
  "cx",
  "cy",
  "d",
  "fill",
  "height",
  "points",
  "r",
  "rx",
  "ry",
  "width",
  "x",
  "y",
  "x1",
  "x2",
  "y1",
  "y2",
];
const icons = Object.entries(iconPaths);

describe("iconPaths", () => {
  it("ADR-0013: the set holds the icons of both files, each named in Lucide's kebab-case", () => {
    expect(icons.length).toBeGreaterThan(100);
    expect(icons.filter(([name]) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name))).toEqual([]);
  });

  it.each(icons)("ADR-0013: %s is made only of Lucide's shapes and their geometry", (_name, svg) => {
    const tags = [...svg.matchAll(/<\/?([a-z]+)/g)].map(([, tag]) => tag);
    const names = [...svg.matchAll(/\s([a-z0-9-]+)=/g)].map(([, name]) => name);
    expect(tags.length).toBeGreaterThan(0);
    expect(tags.filter((tag) => !shapes.includes(tag ?? ""))).toEqual([]);
    expect(names.filter((name) => !attributes.includes(name ?? ""))).toEqual([]);
  });
});

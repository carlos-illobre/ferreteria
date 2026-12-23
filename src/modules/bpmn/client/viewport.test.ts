// RF-PN-05, «acercar, alejar y ajustar a la pantalla» (ADR-0051 §3): zooming keeps the point under the pointer still,
// within 20 % and 400 %; fitting shows the whole drawing centred, never above its real size.
import { describe, expect, it } from "vitest";
import { testModel } from "../shared/modelFixtures";
import { pooledProcess, simpleProcess } from "./editorFixtures";
import { viewport } from "./viewport";

const view = { x: 10, y: 20, scale: 1 };

describe("viewport (RF-PN-05)", () => {
  it("turns a point of the screen into one of the drawing", () => {
    expect(viewport.toDrawing({ x: 10, y: 20, scale: 2 }, { x: 110, y: 220 })).toEqual({ x: 50, y: 100 });
  });

  it.each([
    { factor: 2, scale: 2 },
    { factor: 0.5, scale: 0.5 },
    { factor: 10, scale: 4 },
    { factor: 0.01, scale: 0.2 },
  ])("zooms by $factor around a point that stays under the pointer", ({ factor, scale }) => {
    const pointer = { x: 300, y: 200 };
    const before = viewport.toDrawing(view, pointer);
    const zoomed = viewport.zoomAt(view, factor, pointer);
    expect(zoomed.scale).toBe(scale);
    expect(viewport.toDrawing(zoomed, pointer)).toEqual(before);
  });

  it("moves the drawing", () => {
    expect(viewport.panBy(view, { x: -5, y: 30 })).toEqual({ x: 5, y: 50, scale: 1 });
  });

  it("fits a small drawing centred at its real size", () => {
    // simpleProcess spans x 82 to 418 and y 60 to 240.
    expect(viewport.fit(simpleProcess(), { width: 1000, height: 600 })).toEqual({ x: 250, y: 150, scale: 1 });
  });

  it("fits a large drawing into the screen, less the padding", () => {
    const fitted = viewport.fit(simpleProcess(), { width: 216, height: 600 }, 0);
    expect(fitted.scale).toBeCloseTo(216 / 336);
    expect(fitted.x).toBeCloseTo(-82 * fitted.scale);
  });

  it("fits the whole participant", () => {
    expect(viewport.fit(pooledProcess(), { width: 1000, height: 600 })).toEqual({ x: 200, y: 150, scale: 1 });
  });

  it("counts the names drawn outside their shapes", () => {
    const model = simpleProcess();
    const label = { x: 0, y: 0, width: 10, height: 10 };
    const named = {
      ...model,
      nodes: model.nodes.map((node) => ({ ...node, label })),
      flows: model.flows.map((flow) => ({ ...flow, label: { ...label, x: 900 } })),
    };
    expect(viewport.fit(named, { width: 2000, height: 600 })).toEqual({ x: 545, y: 180, scale: 1 });
  });

  it("places an empty drawing at the padding", () => {
    expect(viewport.fit(testModel([]), { width: 390, height: 844 })).toEqual({ x: 24, y: 24, scale: 1 });
  });
});

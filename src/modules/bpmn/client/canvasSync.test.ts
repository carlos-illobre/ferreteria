// ADR-0051 §1: the first size fits the drawing; another model from the host opens anew; the viewer stays fitted and
// the editor keeps its place; the model the canvas gave back changes nothing.
import { describe, expect, it } from "vitest";
import { openCanvas } from "./canvasFixtures";
import { canvasSync } from "./canvasSync";
import { editHistory } from "./editHistory";
import { pooledProcess, simpleProcess } from "./editorFixtures";
import { moveElements } from "./moveElements";

const model = simpleProcess();
const size = { width: 1000, height: 600 };
const fitted = { x: 250, y: 150, scale: 1 };

describe("canvasSync", () => {
  it("waits for a size", () => {
    expect(
      canvasSync(openCanvas(model), { model, seen: null, size: { width: 0, height: 0 }, isEdit: true }),
    ).toBeNull();
  });

  it("fits the drawing the first time", () => {
    expect(canvasSync(openCanvas(model), { model, seen: null, size, isEdit: true })?.view).toEqual(fitted);
  });

  it("opens another model from the host anew, fitted", () => {
    const other = pooledProcess();
    const next = canvasSync(openCanvas(model, { selected: ["Task"] }), {
      model: other,
      seen: model,
      size,
      isEdit: true,
    });
    expect(next?.steps.present).toBe(other);
    expect(next?.selected).toEqual([]);
    expect(editHistory.canUndo(next?.steps ?? editHistory.start(other))).toBe(false);
  });

  it("keeps the changes when the host gives back the model on screen, or the same model again", () => {
    const moved = moveElements(model, ["Task"], { x: 5, y: 0 });
    const state = openCanvas(model, { steps: editHistory.record(editHistory.start(model), moved) });
    expect(canvasSync(state, { model: moved, seen: model, size, isEdit: true })).toBeNull();
    expect(canvasSync(state, { model, seen: model, size, isEdit: true })).toBeNull();
  });

  it("RF-PN-16: with a readable scale, opens no smaller than it", () => {
    const small = { width: 200, height: 600 };
    const next = canvasSync(openCanvas(model), {
      model,
      seen: null,
      size: small,
      isEdit: false,
      readable: 0.9,
    });
    expect(next?.view.scale).toBe(0.9);
  });

  it("fits the viewer again when the size changes", () => {
    expect(canvasSync(openCanvas(model), { model, seen: model, size, isEdit: false })?.view).toEqual(fitted);
  });
});

// RF-PN-17, ADR-0014: what is added grows in, what changes place glides, a line drawn anew traces itself and the
// drawing glides when zoomed; nothing moves with motion off, with reduced motion or while dragging.
import { describe, expect, it } from "vitest";
import { type Animatable, canvasMotion, type MotionNow } from "./canvasMotion";

const fake = (length = 0) => {
  const calls: { keyframes: Keyframe[]; options: KeyframeAnimationOptions }[] = [];
  const element: Animatable & { getTotalLength: () => number } = {
    animate: (keyframes, options) => calls.push({ keyframes, options }),
    getTotalLength: () => length,
  };
  return { element, calls };
};

const free: MotionNow = { isOn: true, isOpen: true, isDragging: false, known: new Set(["Old"]) };
const box = { x: 10, y: 10, width: 10, height: 10 };

describe("canvasMotion (ADR-0014)", () => {
  it("is on only with the host's setting and without reduced motion", () => {
    expect(canvasMotion.isOn(true, undefined)).toBe(true);
    expect(canvasMotion.isOn(true, { matches: false })).toBe(true);
    expect(canvasMotion.isOn(true, { matches: true })).toBe(false);
    expect(canvasMotion.isOn(false, { matches: false })).toBe(false);
  });

  it("grows in a shape added after the diagram opened", () => {
    const { element, calls } = fake();
    canvasMotion.placed(element, { id: "New", before: null, after: box }, free);
    expect(calls[0]?.keyframes).toEqual([
      { opacity: 0, transform: "scale(0.6)" },
      { opacity: 1, transform: "none" },
    ]);
    canvasMotion.placed(element, { id: "New", before: null, after: box }, { ...free, isOpen: false });
    // Old was in the drawing already: it comes back into the screen, it was not added.
    canvasMotion.placed(element, { id: "Old", before: null, after: box }, free);
    expect(calls).toHaveLength(1);
  });

  it("glides a shape from where it was, and leaves one that did not move", () => {
    const { element, calls } = fake();
    canvasMotion.placed(element, { id: "Old", before: { ...box, x: 40, y: 0 }, after: box }, free);
    expect(calls[0]?.keyframes).toEqual([{ transform: "translate(30px, -10px)" }, { transform: "none" }]);
    canvasMotion.placed(element, { id: "Old", before: box, after: box }, free);
    expect(calls).toHaveLength(1);
  });

  it("moves nothing while dragging or with motion off", () => {
    const { element, calls } = fake(10);
    const changed = { id: "Old", isFirst: false };
    canvasMotion.placed(
      element,
      { id: "Old", before: { ...box, x: 0 }, after: box },
      { ...free, isDragging: true },
    );
    canvasMotion.placed(element, { id: "New", before: null, after: box }, { ...free, isOn: false });
    canvasMotion.redrawn(element, changed, { ...free, isDragging: true });
    canvasMotion.redrawn(element, changed, { ...free, isOpen: false });
    canvasMotion.redrawn(element, { id: "Old", isFirst: true }, free);
    canvasMotion.redrawn(null, changed, free);
    expect(calls).toEqual([]);
  });

  it("traces a line drawn anew along its length: one just added, or one whose points changed", () => {
    const { element, calls } = fake(120);
    canvasMotion.redrawn(element, { id: "Old", isFirst: false }, free);
    canvasMotion.redrawn(element, { id: "New", isFirst: true }, free);
    expect(calls).toHaveLength(2);
    expect(calls[0]?.keyframes).toEqual([
      { strokeDasharray: "120 120", strokeDashoffset: 120 },
      { strokeDasharray: "120 120", strokeDashoffset: 0 },
    ]);
  });

  it("glides the drawing from one place and scale to the other", () => {
    const { element, calls } = fake();
    canvasMotion.viewGlide(element, { x: 0, y: 0, scale: 1 }, { x: 10, y: -5, scale: 2 });
    expect(calls[0]?.keyframes).toEqual([
      { transform: "translate(0px, 0px) scale(1)" },
      { transform: "translate(10px, -5px) scale(2)" },
    ]);
  });
});

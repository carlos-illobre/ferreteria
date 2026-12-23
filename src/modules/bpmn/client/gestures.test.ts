// RF-PN-16, ADR-0051 §3 («Celular»): invented pointer events turned into gestures. Two fingers zoom around their
// middle; one finger on an element moves it and on the background moves the drawing; a tap chooses; a double tap
// opens the name; lifting a finger in the middle of a pinch does not make the drawing jump.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import type { Point } from "../shared/types";
import { fewElements, openCanvas } from "./canvasFixtures";
import { canvasState } from "./canvasState";
import { simpleProcess } from "./editorFixtures";
import { type Gestured, type PointerInput, doubleTapTime, gestures, touchSlop } from "./gestures";

const model = simpleProcess();
const rules = { isEdit: true, limits: defaultBpmnLimits };
const task = { x: 250, y: 100 };
const background = { x: 600, y: 400 };

const finger = (at: Point, more: Partial<PointerInput> = {}): PointerInput => ({
  id: 1,
  at,
  time: 0,
  isTouch: true,
  isShift: false,
  ...more,
});

const opened = (patch = {}): Gestured => ({
  canvas: openCanvas(model, patch),
  gestures: gestures.start(false),
  refusal: null,
});

const tap = (from: Gestured, at: Point, { time = 0, isEdit = true } = {}): Gestured => {
  const pressed = gestures.down(from, finger(at, { time }), { ...rules, isEdit });
  return gestures.up(pressed, finger(at, { time: time + 60 }), { ...rules, isEdit });
};

// Two fingers down, 100 px apart around (150, 200).
const pinched = (): Gestured => {
  const one = gestures.down(opened(), finger({ x: 100, y: 200 }), rules);
  return gestures.down(one, finger({ x: 200, y: 200 }, { id: 2 }), rules);
};

describe("gestures (RF-PN-16)", () => {
  it("zooms in and out with two fingers around their middle", () => {
    const apart = gestures.move(pinched(), finger({ x: 250, y: 200 }, { id: 2 }), true);
    expect(apart.canvas.view.scale).toBeCloseTo(1.5);
    const near = gestures.move(apart, finger({ x: 150, y: 200 }, { id: 2 }), true);
    expect(near.canvas.view.scale).toBeCloseTo(0.5);
    expect(near.canvas.view).toEqual({ x: 50, y: 100, scale: 0.5 });
  });

  it("drops what one finger was moving when a second one comes", () => {
    const pressed = gestures.down(opened(), finger(task), rules);
    const moved = gestures.move(pressed, finger({ x: 300, y: 150 }), true);
    expect(canvasState.shown(moved.canvas)).not.toBe(model);
    const two = gestures.down(moved, finger(background, { id: 2 }), rules);
    expect(two.canvas.drag).toBeNull();
    expect(
      gestures.up(gestures.up(two, finger(task), rules), finger(background, { id: 2 }), rules).canvas.steps,
    ).toBe(pressed.canvas.steps);
  });

  it("does not jump when a finger is lifted in the middle of a pinch, and the other moves the drawing on", () => {
    const zoomed = gestures.move(pinched(), finger({ x: 250, y: 200 }, { id: 2 }), true);
    const lifted = gestures.up(zoomed, finger({ x: 100, y: 200 }), rules);
    expect(lifted.canvas.view).toEqual(zoomed.canvas.view);
    const panned = gestures.move(lifted, finger({ x: 270, y: 210 }, { id: 2 }), true);
    expect(panned.canvas.view).toEqual({
      ...zoomed.canvas.view,
      x: zoomed.canvas.view.x + 20,
      y: zoomed.canvas.view.y + 10,
    });
    expect(gestures.up(panned, finger({ x: 270, y: 210 }, { id: 2 }), rules).canvas.drag).toBeNull();
  });

  it("does not follow a third finger", () => {
    const three = gestures.down(pinched(), finger({ x: 0, y: 0 }, { id: 3 }), rules);
    expect(three).toEqual({ ...pinched(), refusal: null });
    expect(gestures.move(three, finger({ x: 50, y: 50 }, { id: 3 }), true).canvas).toBe(three.canvas);
    expect(gestures.up(three, finger({ x: 50, y: 50 }, { id: 3 }), rules).canvas).toBe(three.canvas);
  });

  it("moves an element with one finger once it travels past the slop", () => {
    const pressed = gestures.down(opened(), finger(task), rules);
    expect(pressed.canvas.selected).toEqual(["Task"]);
    const jitter = gestures.move(pressed, finger({ x: task.x + touchSlop - 1, y: task.y }), true);
    expect(jitter.canvas).toBe(pressed.canvas);
    const moved = gestures.move(jitter, finger({ x: 290, y: 130 }), true);
    const released = gestures.up(moved, finger({ x: 290, y: 130 }), rules);
    expect(released.canvas.steps.present.nodes[1]?.bounds).toMatchObject({ x: 240, y: 90 });
  });

  it("moves the drawing with one finger on the background", () => {
    const pressed = gestures.down(opened({ selected: ["Task"] }), finger(background), rules);
    expect(pressed.canvas.selected).toEqual([]);
    const moved = gestures.move(pressed, finger({ x: 560, y: 450 }), true);
    expect(moved.canvas.view).toEqual({ x: -40, y: 50, scale: 1 });
  });

  it("chooses with a tap, which with the mouse may wander less", () => {
    const tapped = tap(opened(), task);
    expect(tapped.canvas.selected).toEqual(["Task"]);
    expect(tapped.canvas.steps.present).toBe(model);
    const mouse = gestures.down(opened(), finger(task, { isTouch: false }), rules);
    const wandered = gestures.move(mouse, finger({ x: task.x + 5, y: task.y }, { isTouch: false }), true);
    expect(wandered.gestures.press).toBeNull();
    expect(wandered.gestures.isTouch).toBe(false);
  });

  it("opens the name with a double tap, as a double click does", () => {
    const twice = tap(tap(opened(), task), { x: task.x + 5, y: task.y }, { time: 300 });
    expect(twice.canvas.naming).toBe("Task");
    expect(twice.gestures.lastTap).toBeNull();
    expect(tap(twice, task, { time: 400 }).canvas.naming).toBeNull();
  });

  it.each([
    { name: "too late", first: task, second: task, time: doubleTapTime + 1, isEdit: true },
    { name: "too far apart", first: task, second: { x: 290, y: 100 }, time: 200, isEdit: true },
    { name: "on the background", first: background, second: background, time: 200, isEdit: true },
    { name: "in the viewer", first: task, second: task, time: 200, isEdit: false },
  ])("does not open the name with two taps $name", ({ first, second, time, isEdit }) => {
    const once = tap(opened(), first, { isEdit });
    expect(tap(once, second, { time, isEdit }).canvas.naming).toBeNull();
  });

  it("is no tap once the finger moved, nor when the press placed an element past the limit", () => {
    const pressed = gestures.down(opened(), finger(task), rules);
    const moved = gestures.move(pressed, finger({ x: 300, y: 150 }), true);
    expect(gestures.up(moved, finger({ x: 300, y: 150 }), rules).gestures.lastTap).toBeNull();
    const placing = { ...opened({ creating: "task" }) };
    const refused = gestures.down(placing, finger(background), { ...rules, limits: fewElements(5) });
    expect(refused.refusal?.code).toBe("too_many_elements");
  });

  it("follows a button's pointer, connecting, without taking it for a tap", () => {
    const followed = gestures.track(gestures.start(true), finger(task));
    const connecting = { ...opened({ selected: ["Start"] }), gestures: followed };
    connecting.canvas = {
      ...connecting.canvas,
      drag: { kind: "connect", fromId: "Start", to: task, target: null },
    };
    const moved = gestures.move(connecting, finger({ x: 400, y: 100 }), true);
    expect(canvasState.targetOf(moved.canvas)).toBe("End");
    const joined = gestures.up(moved, finger({ x: 400, y: 100 }), rules);
    expect(joined.canvas.steps.present.flows).toHaveLength(model.flows.length + 1);
    expect(joined.gestures).toMatchObject({ fingers: [], lastTap: null });
    expect(gestures.track(followed, finger(task, { id: 2 }))).toBe(followed);
  });

  it("marks what is under the mouse with no button down, and lets go of a pointer it did not follow", () => {
    const hovered = gestures.move(opened(), finger(task, { isTouch: false }), true);
    expect(hovered.canvas.hovered).toBe("Task");
    expect(gestures.up(hovered, finger(task), rules)).toEqual(hovered);
  });

  it("stops what it was doing when the browser takes the pointer", () => {
    const moved = gestures.move(
      gestures.down(opened(), finger(task), rules),
      finger({ x: 300, y: 150 }),
      true,
    );
    const cancelled = gestures.cancel(moved, finger({ x: 300, y: 150 }));
    expect(cancelled.canvas.drag).toBeNull();
    expect(cancelled.canvas.steps.present).toBe(model);
    expect(cancelled.gestures).toMatchObject({ fingers: [], press: null, pinch: null });
  });
});

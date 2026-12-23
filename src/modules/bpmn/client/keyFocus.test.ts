// RF-PN-18: Tab walks the elements in the process's order, choosing each in the editor and bringing it into the
// screen, and leaves the canvas past either end; after a delete, the focus goes to the next element left.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import { openCanvas } from "./canvasFixtures";
import type { CanvasState } from "./canvasState";
import { testModel, testNode } from "../shared/modelFixtures";
import { pooledProcess } from "./editorFixtures";
import { removeElements } from "./removeElements";
import type { KeyContext, KeyDone } from "./keyDone";
import type { KeyCommand } from "./keyboardMap";
import { keyFocus } from "./keyFocus";
import { runKeyCommand } from "./runKeyCommand";

const model = pooledProcess();
const tab = { kind: "tab", isBack: false } as const;
const back = { kind: "tab", isBack: true } as const;
const run = (state: CanvasState, command: KeyCommand, patch: Partial<KeyContext> = {}): KeyDone | null =>
  runKeyCommand(state, command, {
    limits: defaultBpmnLimits,
    clip: null,
    focused: null,
    screen: { width: 1000, height: 600 },
    isEdit: true,
    ...patch,
  });
const ran = (state: CanvasState, command: KeyCommand, patch: Partial<KeyContext> = {}): KeyDone =>
  run(state, command, patch) as KeyDone;

describe("keyFocus: Tab (RF-PN-18)", () => {
  it("goes from the canvas to the first element and on in the process's order, choosing each", () => {
    const first = ran(openCanvas(model), tab);
    expect(first.focus).toBe("Start");
    expect(first.state.selected).toEqual(["Start"]);
    const second = ran(first.state, tab, { focused: "Start" });
    expect(second).toMatchObject({ focus: "Task", said: null });
    expect(second.state.selected).toEqual(["Task"]);
    expect(ran(second.state, back, { focused: "Task" }).focus).toBe("Start");
  });

  it("leaves Tab to the browser past either end", () => {
    expect(run(openCanvas(model), back)).toBeNull();
    expect(run(openCanvas(model), back, { focused: "Start" })).toBeNull();
    expect(run(openCanvas(model), tab, { focused: "Lane_b" })).toBeNull();
  });

  it("brings an element off the screen into it", () => {
    const { state } = ran(openCanvas(model, { view: { x: -2000, y: 0, scale: 1 } }), tab);
    expect(state.view.x).toBe(-58);
  });

  it("walks the viewer without choosing", () => {
    const { state, focus } = ran(openCanvas(model), tab, { isEdit: false });
    expect(focus).toBe("Start");
    expect(state.selected).toEqual([]);
  });
});

describe("keyFocus: after a delete (RF-PN-18)", () => {
  it("goes to the next element left, else the one before, else nowhere", () => {
    const after = (id: string) => keyFocus.afterRemove(model, removeElements(model, [id]), id);
    expect(after("Task")).toBe("End");
    expect(after("Lane_b")).toBe("Lane_a");
    const alone = testModel([testNode("Start", "start", { x: 0, y: 0 })]);
    expect(keyFocus.afterRemove(alone, testModel([]), "Start")).toBeNull();
  });

  it("keeps the focus on an element the model still has", () => {
    expect(keyFocus.kept(model, "Task")).toBe("Task");
    expect(keyFocus.kept(model, "Gone")).toBeNull();
    expect(keyFocus.kept(model, null)).toBeNull();
  });
});

// RF-PN-18, RF-PN-05: each key does its operation, as one step to undo, said, with the focus where it acts next.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import type { BpmnModel, BpmnNode } from "../shared/types";
import { fewElements, openCanvas } from "./canvasFixtures";
import type { CanvasState } from "./canvasState";
import type { Clip } from "./clipboard";
import { pooledProcess, simpleProcess } from "./editorFixtures";
import type { KeyContext, KeyDone } from "./keyDone";
import type { KeyCommand } from "./keyboardMap";
import { runKeyCommand } from "./runKeyCommand";

const model = pooledProcess();
const screen = { width: 1000, height: 600 };
const context = (patch: Partial<KeyContext> = {}): KeyContext => ({
  limits: defaultBpmnLimits,
  clip: null,
  focused: null,
  screen,
  isEdit: true,
  ...patch,
});
const run = (state: CanvasState, command: KeyCommand, patch: Partial<KeyContext> = {}): KeyDone | null =>
  runKeyCommand(state, command, context(patch));
const ran = (state: CanvasState, command: KeyCommand, patch: Partial<KeyContext> = {}): KeyDone =>
  run(state, command, patch) as KeyDone;
const ids = (shown: BpmnModel): string[] => shown.nodes.map(({ id }) => id);

describe("runKeyCommand: editing (RF-PN-18, RF-PN-05)", () => {
  it("moves what is chosen 10 px as one step, and says it", () => {
    const done = ran(openCanvas(model, { selected: ["Task", "Lane_a"] }), {
      kind: "move",
      by: { x: 10, y: 0 },
    });
    expect(done.state.steps.present.nodes[1]?.bounds.x).toBe((model.nodes[1]?.bounds.x ?? 0) + 10);
    expect(done.state.steps.past?.model).toBe(model);
    expect(done).toMatchObject({ focus: "Task", said: { change: "moved", id: "Task" } });
  });

  it("moves nothing when nothing chosen can move", () => {
    expect(
      run(openCanvas(model, { selected: ["Flow_a"] }), { kind: "move", by: { x: 10, y: 0 } }),
    ).toBeNull();
  });

  it.each([
    ["task", "Task"],
    ["exclusive", "Task"],
    ["parallel", "Task"],
    ["end", "Store"],
  ] as const)("adds the next %s already connected, chooses it and says it", (node, from) => {
    const done = ran(openCanvas(model, { selected: [from] }), { kind: "append", node });
    const { id, kind } = done.state.steps.present.nodes.at(-1) as BpmnNode;
    expect(kind).toBe(node);
    expect(done.state.steps.present.flows.at(-1)).toMatchObject({ source: from, target: id });
    expect(done.state.selected).toEqual([id]);
    expect(done).toMatchObject({ focus: id, said: { change: "added", id } });
  });

  it("adds nothing after an end event, nor with none or several chosen", () => {
    expect(run(openCanvas(model, { selected: ["End"] }), { kind: "append", node: "task" })).toBeNull();
    expect(run(openCanvas(model), { kind: "append", node: "task" })).toBeNull();
    expect(
      run(openCanvas(model, { selected: ["Task", "Store"] }), { kind: "append", node: "task" }),
    ).toBeNull();
  });

  it("refuses the next element past the limit, and changes nothing (RF-PN-13)", () => {
    const state = openCanvas(model, { selected: ["Task"] });
    const done = ran(state, { kind: "append", node: "task" }, { limits: fewElements(12) });
    expect(done.refusal?.code).toBe("too_many_elements");
    expect(done.state).toBe(state);
    expect(done.said).toBeNull();
    expect(done.focus).toBeUndefined();
  });

  it("opens the chosen element's name, and nothing for one without a name or several", () => {
    expect(ran(openCanvas(model, { selected: ["Task"] }), { kind: "rename" }).state.naming).toBe("Task");
    expect(run(openCanvas(model, { selected: ["Link"] }), { kind: "rename" })).toBeNull();
    expect(run(openCanvas(model, { selected: ["Task", "End"] }), { kind: "rename" })).toBeNull();
    expect(run(openCanvas(model), { kind: "rename" })).toBeNull();
  });

  it("deletes what is chosen, says it and goes to the next element left", () => {
    const done = ran(openCanvas(model, { selected: ["Task"] }), { kind: "remove" }, { focused: "Task" });
    expect(ids(done.state.steps.present)).toEqual(["Start", "End", "Store"]);
    expect(done).toMatchObject({ focus: "End", said: { change: "removed", model, id: "Task" } });
    expect(done.state.selected).toEqual(["End"]);
  });

  it("after the last element, goes to the one before; with none left, to the canvas", () => {
    expect(ran(openCanvas(model, { selected: ["Lane_b"] }), { kind: "remove" }).focus).toBe("Lane_a");
    const alone = { ...simpleProcess(), nodes: [], flows: [], annotations: [], associations: [] };
    const one = { ...alone, annotations: simpleProcess().annotations };
    const done = ran(openCanvas(one, { selected: ["Note"] }), { kind: "remove" });
    expect(done.focus).toBeNull();
    expect(done.state.selected).toEqual([]);
    expect(run(openCanvas(model), { kind: "remove" })).toBeNull();
  });
});

describe("runKeyCommand: undo, copy and paste (RF-PN-18, RF-PN-05)", () => {
  const moved = ran(openCanvas(model, { selected: ["Task"] }), { kind: "move", by: { x: 0, y: 10 } }).state;

  it("undoes and redoes, keeping the focus on its element", () => {
    const undone = ran(moved, { kind: "undo" }, { focused: "Task" });
    expect(undone.state.steps.present).toBe(model);
    expect(undone).toMatchObject({ focus: "Task", said: { change: "undone", id: null } });
    expect(undone.state.selected).toEqual(["Task"]);
    const redone = ran(undone.state, { kind: "redo" }, { focused: "Task" });
    expect(redone.state.steps.present).toBe(moved.steps.present);
    expect(redone.said?.change).toBe("redone");
  });

  it("puts the focus on the canvas when its element is gone", () => {
    const added = ran(openCanvas(model, { selected: ["Task"] }), { kind: "append", node: "task" });
    const undone = ran(added.state, { kind: "undo" }, { focused: added.focus ?? null });
    expect(undone.focus).toBeNull();
    expect(undone.state.selected).toEqual([]);
  });

  it("keeps Ctrl+Z from the browser with nothing to undo, and says nothing", () => {
    const state = openCanvas(model);
    expect(ran(state, { kind: "undo" })).toMatchObject({ state, said: null });
    expect(ran(state, { kind: "redo" })).toMatchObject({ state, said: null });
  });

  it("copies what is chosen and pastes it 20 px aside, chosen, as one step", () => {
    const copied = ran(openCanvas(model, { selected: ["Task", "End"] }), { kind: "copy" });
    expect(copied.said?.change).toBe("copied");
    expect(copied.state.steps.present).toBe(model);
    const pasted = ran(copied.state, { kind: "paste" }, { clip: copied.clip });
    const shown = pasted.state.steps.present;
    expect(shown.nodes).toHaveLength(model.nodes.length + 2);
    expect(pasted.state.selected).toHaveLength(2);
    expect(pasted).toMatchObject({ focus: pasted.state.selected[0], said: { change: "pasted" } });
    const xOf = (clip: Clip | null): number => (clip as Clip).nodes[0]?.bounds.x as number;
    expect(xOf(pasted.clip)).toBe(xOf(copied.clip) + 20);
  });

  it("copies nothing without a node or a note chosen, and pastes nothing without a copy", () => {
    expect(run(openCanvas(model, { selected: ["Flow_a"] }), { kind: "copy" })).toBeNull();
    expect(run(openCanvas(model), { kind: "paste" })).toBeNull();
  });

  it("refuses a paste past the limit and keeps the copy (RF-PN-13)", () => {
    const { clip } = ran(openCanvas(model, { selected: ["Task"] }), { kind: "copy" });
    const done = ran(openCanvas(model), { kind: "paste" }, { clip, limits: fewElements(12) });
    expect(done.refusal?.code).toBe("too_many_elements");
    expect(done.clip).toBe(clip);
  });
});

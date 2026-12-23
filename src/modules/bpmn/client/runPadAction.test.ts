// RF-PN-05, CU-22 steps 3 and 4: each button beside the chosen element does its part.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import { testModel, testNode } from "../shared/modelFixtures";
import { fewElements, openCanvas } from "./canvasFixtures";
import type { CanvasState } from "./canvasState";
import { pooledProcess } from "./editorFixtures";
import type { PadAction } from "./padActions";
import { runPadAction } from "./runPadAction";

const model = pooledProcess();
const at = { x: 1, y: 2 };
const run = (state: CanvasState, action: PadAction, limits = defaultBpmnLimits) =>
  runPadAction(state, { action, at, limits });

describe("runPadAction (CU-22)", () => {
  it.each(["task", "exclusive", "end"] as const)(
    "adds the next %s already connected, and chooses it",
    (kind) => {
      const { state } = run(openCanvas(model, { selected: ["Task"] }), kind);
      const added = state.steps.present.nodes.at(-1);
      expect(added?.kind).toBe(kind);
      expect(state.steps.present.flows.at(-1)).toMatchObject({ source: "Task", target: added?.id });
      expect(state.selected).toEqual([added?.id]);
    },
  );

  it("adds nothing after an end event", () => {
    const before = openCanvas(model, { selected: ["End"] });
    expect(run(before, "task").state).toBe(before);
  });

  it("refuses the next element past the limit (RF-PN-13)", () => {
    expect(run(openCanvas(model, { selected: ["Task"] }), "task", fewElements(12)).refusal?.code).toBe(
      "too_many_elements",
    );
  });

  it("changes the kind to the similar one, or leaves it when it cannot", () => {
    const alone = testModel([testNode("G", "exclusive", { x: 0, y: 0 })]);
    const { state } = run(openCanvas(alone, { selected: ["G"] }), "changeKind");
    expect(state.steps.present.nodes[0]?.kind).toBe("parallel");
    expect(state.selected).toEqual(["G"]);
    const end = openCanvas(model, { selected: ["End"] });
    expect(run(end, "changeKind").state).toBe(end);
    const task = openCanvas(model, { selected: ["Task"] });
    expect(run(task, "changeKind").state).toBe(task);
    const link = openCanvas(model, { selected: ["Link"] });
    expect(run(link, "changeKind").state).toBe(link);
  });

  it("opens the name's text box", () => {
    expect(run(openCanvas(model, { selected: ["Lane_a"] }), "rename").state.naming).toBe("Lane_a");
  });

  it("starts a line at the pointer", () => {
    expect(run(openCanvas(model, { selected: ["Note"] }), "connect").state.drag).toEqual({
      kind: "connect",
      fromId: "Note",
      to: at,
      target: null,
    });
  });

  it("deletes everything chosen, as one step", () => {
    const { state } = run(openCanvas(model, { selected: ["Store", "Note"] }), "remove");
    expect(state.steps.present.nodes.map(({ id }) => id)).toEqual(["Start", "Task", "End"]);
    expect(state.steps.present.annotations).toEqual([]);
    expect(state.selected).toEqual([]);
  });

  it("does nothing with nothing chosen", () => {
    const state = openCanvas(model);
    expect(run(state, "remove").state).toBe(state);
  });
});

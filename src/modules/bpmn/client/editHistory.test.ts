// RF-PN-05, «deshacer y rehacer todo lo hecho desde que se abrió» (ADR-0051 §3): without a limit, and a change that
// changes nothing is no step.
import { describe, expect, it } from "vitest";
import { emptyModel } from "../shared/emptyModel";
import { addNode } from "./addNode";
import { simpleProcess } from "./editorFixtures";
import { editHistory } from "./editHistory";
import { rename } from "./rename";

describe("editHistory (RF-PN-05)", () => {
  it("undoes and redoes each change in order", () => {
    const first = simpleProcess();
    const second = rename(first, "Task", "Cobrar");
    const third = addNode(second, "task", { x: 600, y: 100 }).model;
    let steps = editHistory.record(editHistory.record(editHistory.start(first), second), third);
    expect([editHistory.canUndo(steps), editHistory.canRedo(steps)]).toEqual([true, false]);
    steps = editHistory.undo(steps);
    expect(steps.present).toBe(second);
    steps = editHistory.undo(steps);
    expect(steps.present).toBe(first);
    expect([editHistory.canUndo(steps), editHistory.canRedo(steps)]).toEqual([false, true]);
    steps = editHistory.redo(editHistory.redo(steps));
    expect(steps.present).toBe(third);
  });

  it("does nothing when there is nothing to undo or redo", () => {
    const steps = editHistory.start(simpleProcess());
    expect(editHistory.undo(steps)).toBe(steps);
    expect(editHistory.redo(steps)).toBe(steps);
  });

  it("forgets what was undone once something else changes", () => {
    const first = simpleProcess();
    const steps = editHistory.undo(
      editHistory.record(editHistory.start(first), rename(first, "Task", "Cobrar")),
    );
    const other = editHistory.record(steps, rename(first, "Task", "Armar"));
    expect(editHistory.canRedo(other)).toBe(false);
    expect(editHistory.undo(other).present).toBe(first);
  });

  it("records no step for a change that changes nothing", () => {
    const model = simpleProcess();
    const steps = editHistory.start(model);
    expect(editHistory.record(steps, rename(model, "Nobody", "Cobrar"))).toBe(steps);
  });

  it("undoes every change since it opened, without a limit", () => {
    const first = emptyModel();
    let steps = editHistory.start(first);
    for (let n = 0; n < 2000; n += 1) {
      steps = editHistory.record(steps, addNode(steps.present, "task", { x: n * 10, y: 0 }).model);
    }
    expect(steps.present.nodes).toHaveLength(2001);
    while (editHistory.canUndo(steps)) steps = editHistory.undo(steps);
    expect(steps.present).toBe(first);
  });
});

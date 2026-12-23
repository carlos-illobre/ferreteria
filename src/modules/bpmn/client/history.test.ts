// RF-PN-05, «deshacer y rehacer todo lo hecho desde que se abrió» (ADR-0051 §3): without a limit, and a change that
// changes nothing is no step.
import { describe, expect, it } from "vitest";
import { emptyModel } from "../shared/emptyModel";
import { addNode } from "./addNode";
import { simpleProcess } from "./editorFixtures";
import { history } from "./history";
import { rename } from "./rename";

describe("history (RF-PN-05)", () => {
  it("undoes and redoes each change in order", () => {
    const first = simpleProcess();
    const second = rename(first, "Task", "Cobrar");
    const third = addNode(second, "task", { x: 600, y: 100 }).model;
    let steps = history.record(history.record(history.start(first), second), third);
    expect([history.canUndo(steps), history.canRedo(steps)]).toEqual([true, false]);
    steps = history.undo(steps);
    expect(steps.present).toBe(second);
    steps = history.undo(steps);
    expect(steps.present).toBe(first);
    expect([history.canUndo(steps), history.canRedo(steps)]).toEqual([false, true]);
    steps = history.redo(history.redo(steps));
    expect(steps.present).toBe(third);
  });

  it("does nothing when there is nothing to undo or redo", () => {
    const steps = history.start(simpleProcess());
    expect(history.undo(steps)).toBe(steps);
    expect(history.redo(steps)).toBe(steps);
  });

  it("forgets what was undone once something else changes", () => {
    const first = simpleProcess();
    const steps = history.undo(history.record(history.start(first), rename(first, "Task", "Cobrar")));
    const other = history.record(steps, rename(first, "Task", "Armar"));
    expect(history.canRedo(other)).toBe(false);
    expect(history.undo(other).present).toBe(first);
  });

  it("records no step for a change that changes nothing", () => {
    const model = simpleProcess();
    const steps = history.start(model);
    expect(history.record(steps, rename(model, "Nobody", "Cobrar"))).toBe(steps);
  });

  it("undoes every change since it opened, without a limit", () => {
    const first = emptyModel();
    let steps = history.start(first);
    for (let n = 0; n < 2000; n += 1) {
      steps = history.record(steps, addNode(steps.present, "task", { x: n * 10, y: 0 }).model);
    }
    expect(steps.present.nodes).toHaveLength(2001);
    while (history.canUndo(steps)) steps = history.undo(steps);
    expect(steps.present).toBe(first);
  });
});

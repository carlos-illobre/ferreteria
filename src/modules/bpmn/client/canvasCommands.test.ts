// RF-PN-05, RF-PN-11, CU-22: what the host asks through the ref, the text box and the wheel.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import { badFiles, goodFiles } from "../shared/fileFixtures";
import { openCanvas, fewElements } from "./canvasFixtures";
import { canvasCommands } from "./canvasCommands";
import { editHistory } from "./editHistory";
import { pooledProcess, simpleProcess } from "./editorFixtures";
import { moveElements } from "./moveElements";

const model = pooledProcess();
const screen = { width: 1000, height: 600 };
const limits = { limits: defaultBpmnLimits, screen };

describe("canvasCommands (RF-PN-05)", () => {
  it("undoes and redoes a step, dropping what was chosen or going on", () => {
    const moved = moveElements(model, ["Task"], { x: 10, y: 0 });
    const state = openCanvas(model, {
      steps: editHistory.record(editHistory.start(model), moved),
      selected: ["Task"],
      naming: "Task",
    });
    const undone = canvasCommands.undo(state);
    expect(undone).toMatchObject({ selected: [], naming: null, drag: null, creating: null });
    expect(undone.steps.present).toBe(model);
    expect(canvasCommands.redo(undone).steps.present).toBe(moved);
  });

  it("zooms around a point, and the wheel zooms in when rolled up (RF-PN-16: on the computer)", () => {
    expect(canvasCommands.zoom(openCanvas(model), 2, { x: 100, y: 100 }).view).toEqual({
      x: -100,
      y: -100,
      scale: 2,
    });
    expect(canvasCommands.wheelFactor(-100, 0)).toBeGreaterThan(1);
    expect(canvasCommands.wheelFactor(100, 0)).toBeLessThan(1);
    expect(canvasCommands.wheelFactor(1, 1)).toBe(canvasCommands.wheelFactor(16, 0));
    expect(canvasCommands.wheelFactor(1, 7)).toBe(canvasCommands.wheelFactor(1, 0));
  });

  it("fits the drawing to the screen", () => {
    expect(canvasCommands.fit(openCanvas(simpleProcess()), screen).view).toEqual({
      x: 250,
      y: 150,
      scale: 1,
    });
  });

  it("adds a lane, chosen, or refuses it past the limit (RF-PN-13)", () => {
    const { state } = canvasCommands.addLane(openCanvas(model), defaultBpmnLimits);
    expect(state.steps.present.participants[0]?.lanes).toHaveLength(3);
    expect(state.selected).toEqual([state.steps.present.participants[0]?.lanes[2]?.id]);
    expect(canvasCommands.addLane(openCanvas(model), fewElements(12)).refusal?.code).toBe(
      "too_many_elements",
    );
  });

  it("waits to place an element, or stops waiting", () => {
    expect(canvasCommands.startCreate(openCanvas(model, { selected: ["Task"] }), "annotation")).toMatchObject(
      { creating: "annotation", selected: [] },
    );
    expect(canvasCommands.startCreate(openCanvas(model), null).creating).toBeNull();
  });

  it("writes a name as one step and closes the text box", () => {
    const state = canvasCommands.commitName(openCanvas(model, { naming: "Task" }), "Task", "  Cobrar  ");
    expect(state.steps.present.nodes[1]?.name).toBe("Cobrar");
    expect(state.naming).toBeNull();
    expect(editHistory.canUndo(state.steps)).toBe(true);
  });
});

describe("canvasCommands.load (RF-PN-11)", () => {
  it("replaces the drawing with the file as one step that can be undone, fitted, with its notices", () => {
    const { state, read } = canvasCommands.load(
      openCanvas(model, { selected: ["Task"] }),
      goodFiles["camunda-export.bpmn"] ?? "",
      limits,
    );
    expect("notices" in read && read.notices.map(({ code }) => code)).toContain("tasks_converted");
    expect(state.steps.present).toBe("model" in read && read.model);
    expect(state.selected).toEqual([]);
    expect(state.view.scale).toBeLessThanOrEqual(1);
    expect(editHistory.undo(state.steps).present).toBe(model);
  });

  it("refuses a file it cannot draw, changing nothing", () => {
    const before = openCanvas(model);
    const { state, read } = canvasCommands.load(before, badFiles["timer-and-subprocess.bpmn"] ?? "", limits);
    expect(state).toBe(before);
    expect(read).toMatchObject({ code: "unsupported_elements" });
  });
});

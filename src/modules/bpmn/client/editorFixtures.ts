// Invented models for the editor's rules (ADR-0051 §9): a short process with a note, the same inside a participant
// with two lanes, and the check every change must pass (checkModel, ADR-0051 §3).
import { expect } from "vitest";
import { defaultBpmnLimits } from "../shared/bpmnLimits";
import { checkModel } from "../shared/checkModel";
import { testFlow, testModel, testNode } from "../shared/modelFixtures";
import type { BpmnModel, BpmnNode } from "../shared/types";

export const expectValid = (model: BpmnModel): void => {
  expect(checkModel(model, defaultBpmnLimits)).toBeNull();
};

// Start → Task → End in a row (centres 100, 250 and 400, at y 100) and a note under the task.
export const simpleProcess = (): BpmnModel => {
  const start = testNode("Start", "start", { x: 100, y: 100 });
  const task = testNode("Task", "task", { x: 250, y: 100 });
  const end = testNode("End", "end", { x: 400, y: 100 });
  return {
    ...testModel([start, task, end], [testFlow("Flow_a", start, task), testFlow("Flow_b", task, end)]),
    annotations: [{ id: "Note", text: "Revisar", bounds: { x: 200, y: 200, width: 100, height: 40 } }],
    associations: [
      {
        id: "Link",
        annotation: "Note",
        element: "Task",
        waypoints: [
          { x: 250, y: 140 },
          { x: 250, y: 200 },
        ],
      },
    ],
  };
};

// simpleProcess in a participant 600 × 300 at (0, 0): «Mostrador» (y 0 to 150) holds the row, «Depósito» (150 to
// 300) holds a task centred at (250, 225), joined from the first task.
export const pooledProcess = (): BpmnModel => {
  const simple = simpleProcess();
  const store = testNode("Store", "task", { x: 250, y: 225 });
  const task = simple.nodes[1] as BpmnNode;
  return {
    ...simple,
    nodes: [...simple.nodes, store],
    flows: [...simple.flows, testFlow("Flow_c", task, store)],
    annotations: [{ id: "Note", text: "Revisar", bounds: { x: 450, y: 180, width: 100, height: 40 } }],
    associations: [
      {
        id: "Link",
        annotation: "Note",
        element: "Task",
        waypoints: [
          { x: 300, y: 100 },
          { x: 450, y: 200 },
        ],
      },
    ],
    participants: [
      {
        id: "Pool",
        name: "Local",
        bounds: { x: 0, y: 0, width: 600, height: 300 },
        lanes: [
          { id: "Lane_a", name: "Mostrador", height: 150 },
          { id: "Lane_b", name: "Depósito", height: 150 },
        ],
      },
    ],
  };
};

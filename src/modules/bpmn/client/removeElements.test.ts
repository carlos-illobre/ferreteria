// RF-PN-05, «borrarlos»: deleting the chosen elements takes the lines that lose an end with them, and nothing else.
import { describe, expect, it } from "vitest";
import type { BpmnModel } from "../shared/types";
import { expectValid, pooledProcess, simpleProcess } from "./editorFixtures";
import { removeElements } from "./removeElements";

const idsOf = (model: BpmnModel) => ({
  nodes: model.nodes.map(({ id }) => id),
  flows: model.flows.map(({ id }) => id),
  annotations: model.annotations.map(({ id }) => id),
  associations: model.associations.map(({ id }) => id),
  lanes: model.participants.flatMap(({ lanes }) => lanes.map(({ id }) => id)),
});

const onFlow = (): BpmnModel => {
  const model = simpleProcess();
  return { ...model, associations: model.associations.map((link) => ({ ...link, element: "Flow_b" })) };
};

describe("removeElements (RF-PN-05)", () => {
  it.each([
    {
      what: "a node, with its flows and its note's association",
      model: simpleProcess,
      ids: ["Task"],
      left: { nodes: ["Start", "End"], flows: [], annotations: ["Note"], associations: [], lanes: [] },
    },
    {
      what: "a flow, with the association on it",
      model: onFlow,
      ids: ["Flow_b"],
      left: {
        nodes: ["Start", "Task", "End"],
        flows: ["Flow_a"],
        annotations: ["Note"],
        associations: [],
        lanes: [],
      },
    },
    {
      what: "a note, with its association",
      model: simpleProcess,
      ids: ["Note"],
      left: {
        nodes: ["Start", "Task", "End"],
        flows: ["Flow_a", "Flow_b"],
        annotations: [],
        associations: [],
        lanes: [],
      },
    },
    {
      what: "only an association",
      model: simpleProcess,
      ids: ["Link"],
      left: {
        nodes: ["Start", "Task", "End"],
        flows: ["Flow_a", "Flow_b"],
        annotations: ["Note"],
        associations: [],
        lanes: [],
      },
    },
    {
      what: "a lane, its place going to the other",
      model: pooledProcess,
      ids: ["Lane_b"],
      left: {
        nodes: ["Start", "Task", "End", "Store"],
        flows: ["Flow_a", "Flow_b", "Flow_c"],
        annotations: ["Note"],
        associations: ["Link"],
        lanes: ["Lane_a"],
      },
    },
    {
      what: "the participant, its nodes staying",
      model: pooledProcess,
      ids: ["Pool"],
      left: {
        nodes: ["Start", "Task", "End", "Store"],
        flows: ["Flow_a", "Flow_b", "Flow_c"],
        annotations: ["Note"],
        associations: ["Link"],
        lanes: [],
      },
    },
  ])("deletes $what", ({ model, ids, left }) => {
    const removed = removeElements(model(), ids);
    expect(idsOf(removed)).toEqual(left);
    expectValid(removed);
  });

  it("shares what it did not touch", () => {
    const model = simpleProcess();
    const removed = removeElements(model, ["Link"]);
    expect(removed.nodes).toBe(model.nodes);
    expect(removed.flows).toBe(model.flows);
    expect(removed.annotations).toBe(model.annotations);
  });

  it("gives the same model for ids that are none", () => {
    const model = pooledProcess();
    expect(removeElements(model, ["Nobody"])).toBe(model);
  });
});

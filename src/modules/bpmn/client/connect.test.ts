// CU-22 («Una conexión que la norma no permite»), RF-PN-05: what may be joined (canConnect, so the editor marks only
// that) and the line connect draws: a right-angle sequence flow or a straight association to the annotation.
import { describe, expect, it } from "vitest";
import type { BpmnModel, BpmnNode } from "../shared/types";
import { canConnect } from "./canConnect";
import { connect } from "./connect";
import { expectValid, simpleProcess } from "./editorFixtures";
import { routeAssociation } from "./routeAssociation";
import { routeFlow } from "./routeFlow";

const withSecondNote = (): BpmnModel => {
  const model = simpleProcess();
  const note = { id: "Note_2", text: "", bounds: { x: 400, y: 200, width: 100, height: 40 } };
  return { ...model, annotations: [...model.annotations, note] };
};

describe("canConnect (CU-22)", () => {
  it.each([
    { from: "Start", to: "End", isAllowed: true, why: "a start event goes on to an end event" },
    { from: "End", to: "Task", isAllowed: false, why: "no flow leaves an end event" },
    { from: "Task", to: "Start", isAllowed: false, why: "no flow reaches a start event" },
    { from: "Task", to: "Task", isAllowed: false, why: "nothing connects to itself" },
    { from: "Start", to: "Task", isAllowed: false, why: "they are already joined" },
    { from: "Task", to: "Note", isAllowed: false, why: "the note is already on it" },
    { from: "End", to: "Note", isAllowed: true, why: "a note goes on any node" },
    { from: "Note", to: "Start", isAllowed: true, why: "a note is joined from either end" },
    { from: "Flow_a", to: "Note", isAllowed: true, why: "a note goes on a flow" },
    { from: "Note", to: "Note_2", isAllowed: false, why: "two notes are not joined" },
    { from: "Flow_a", to: "Task", isAllowed: false, why: "a flow does not start at a flow" },
    { from: "Task", to: "Nobody", isAllowed: false, why: "the id is none" },
    { from: "Nobody", to: "Task", isAllowed: false, why: "the id is none" },
  ])("$from to $to: $isAllowed, $why", ({ from, to, isAllowed }) => {
    expect(canConnect(withSecondNote(), from, to)).toBe(isAllowed);
  });
});

describe("connect (RF-PN-05)", () => {
  const model = simpleProcess();
  const [start, , end] = model.nodes as [BpmnNode, BpmnNode, BpmnNode];
  const note = model.annotations[0]?.bounds ?? { x: 0, y: 0, width: 0, height: 0 };

  it("draws a sequence flow at right angles, nameless, sharing the rest", () => {
    const joined = connect(model, "Start", "End");
    expect(joined?.id).toBe("Flow_1");
    expect(joined?.model.flows.at(-1)).toEqual({
      id: "Flow_1",
      source: "Start",
      target: "End",
      name: "",
      waypoints: routeFlow(start.bounds, end.bounds),
      label: null,
    });
    expect(joined?.model.nodes).toBe(model.nodes);
    expectValid(joined?.model as BpmnModel);
  });

  it.each([
    { from: "Start", to: "Note", element: "Start" },
    { from: "Note", to: "End", element: "End" },
  ])("draws an association straight from the element to the note ($from to $to)", ({ from, to, element }) => {
    const joined = connect(model, from, to);
    const box = element === "Start" ? start.bounds : end.bounds;
    expect(joined?.model.associations.at(-1)).toEqual({
      id: "Association_1",
      annotation: "Note",
      element,
      waypoints: routeAssociation(box, note),
    });
    expectValid(joined?.model as BpmnModel);
  });

  it("joins a note to the middle of a flow", () => {
    const joined = connect(model, "Flow_b", "Note");
    expect(joined?.model.associations.at(-1)?.waypoints).toEqual(
      routeAssociation({ x: 341, y: 100, width: 0, height: 0 }, note),
    );
    expectValid(joined?.model as BpmnModel);
  });

  it("draws nothing the standard does not allow", () => {
    expect(connect(model, "End", "Start")).toBeNull();
  });
});

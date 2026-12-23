// CU-22 step 4: while connecting, the line goes to the pointer, or is the line connect would make.
import { describe, expect, it } from "vitest";
import type { Annotation, BpmnNode } from "../shared/types";
import { connectRoute } from "./connectRoute";
import { simpleProcess } from "./editorFixtures";
import { routeAssociation } from "./routeAssociation";
import { routeFlow } from "./routeFlow";

const model = simpleProcess();
const to = { x: 500, y: 300 };

describe("connectRoute (CU-22)", () => {
  it("goes from the source's centre to the pointer", () => {
    expect(connectRoute(model, { kind: "connect", fromId: "Task", to, target: null })).toEqual([
      { x: 250, y: 100 },
      to,
    ]);
  });

  it("is the flow connect would draw between two nodes", () => {
    const [start, , end] = model.nodes as [BpmnNode, BpmnNode, BpmnNode];
    const route = connectRoute(model, { kind: "connect", fromId: "Start", to, target: "End" });
    expect(route).toEqual(routeFlow(start.bounds, end.bounds));
  });

  it("is a straight association when an annotation is at either end", () => {
    const note = (model.annotations[0] as Annotation).bounds;
    const end = (model.nodes[2] as BpmnNode).bounds;
    expect(connectRoute(model, { kind: "connect", fromId: "Note", to, target: "End" })).toEqual(
      routeAssociation(note, end),
    );
    expect(connectRoute(model, { kind: "connect", fromId: "End", to, target: "Note" })).toEqual(
      routeAssociation(end, note),
    );
  });
});

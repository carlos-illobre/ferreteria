// RF-PN-02, RF-PN-03, RF-PN-04: a sequence flow ends in an arrowhead and shows its name in its place or above its
// middle (a label of null, as rerouting leaves it); an association is a dotted line.
import { describe, expect, it } from "vitest";
import type { BpmnFlow } from "../../shared/types";
import { lineParts } from "./lineParts";

const flow: BpmnFlow = {
  id: "F",
  source: "A",
  target: "B",
  name: "",
  waypoints: [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 50 },
  ],
  label: null,
};

describe("lineParts (RF-PN-02)", () => {
  it("draws a flow through its points, its arrowhead at the end, pointing along the last segment", () => {
    const [line, head, ...rest] = lineParts.flow(flow);
    expect(line).toEqual({ tag: "path", part: "bpmnFlowLine", attrs: { d: "M0,0 L100,0 L100,50" } });
    expect(head).toEqual({ tag: "path", part: "bpmnArrow", attrs: { d: "M100,50 L95,39 L105,39 Z" } });
    expect(rest).toEqual([]);
  });

  it("draws an arrowhead even on a line without length", () => {
    const still = {
      ...flow,
      waypoints: [
        { x: 5, y: 5 },
        { x: 5, y: 5 },
      ],
    };
    expect(lineParts.flow(still)[1]?.attrs["d"]).toBe("M5,5 L-6,10 L-6,0 Z");
  });

  it("writes a name without a place just above the flow's middle", () => {
    const [name] = lineParts.flow({ ...flow, name: "Sí" }).slice(2);
    expect(name).toMatchObject({ tag: "text", text: "Sí", attrs: { x: 100, y: 25 - 4 - 7 } });
  });

  it("writes a name in its label's place", () => {
    const label = { x: 10, y: 20, width: 30, height: 14 };
    const [name] = lineParts.flow({ ...flow, name: "No", label }).slice(2);
    expect(name?.attrs).toMatchObject({ x: 25, y: 27 });
  });

  it("draws an association as one dotted path", () => {
    expect(
      lineParts.association({ id: "L", annotation: "N", element: "A", waypoints: flow.waypoints }),
    ).toEqual([{ tag: "path", part: "bpmnAssociation", attrs: { d: "M0,0 L100,0 L100,50" } }]);
  });
});

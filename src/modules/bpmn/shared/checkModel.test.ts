// checkModel (ADR-0051 §6, step 5; RF-PN-13, RNF-30): the number of elements, one participant, ids, names, numbers,
// references and lanes; a new diagram and a long one pass.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "./bpmnLimits";
import { checkModel } from "./checkModel";
import { emptyModel } from "./emptyModel";
import { longProcess, testFlow, testModel, testNode } from "./modelFixtures";
import type { BpmnModel } from "./types";

const codeOf = (model: BpmnModel): string => checkModel(model, defaultBpmnLimits)?.code ?? "fine";
const start = testNode("S", "start", { x: 100, y: 100 });
const task = testNode("T", "task", { x: 300, y: 100 });
const simple = testModel([start, task], [testFlow("F", start, task)]);
const long = longProcess(4);
const note = { id: "N", text: "Nota", bounds: { x: 0, y: 300, width: 100, height: 40 } };
const link = {
  id: "L",
  annotation: "N",
  element: "T",
  waypoints: [
    { x: 0, y: 0 },
    { x: 1, y: 1 },
  ],
};
const pool = long.participants[0] ?? {
  id: "",
  name: "",
  bounds: { x: 0, y: 0, width: 0, height: 0 },
  lanes: [],
};

describe("checkModel", () => {
  it("ADR-0051 §4: a new diagram and a long process with lanes and a note pass", () => {
    expect(codeOf(emptyModel())).toBe("fine");
    expect(emptyModel()).toEqual(emptyModel());
    expect(codeOf(long)).toBe("fine");
    expect(codeOf({ ...long, participants: [{ ...pool, lanes: [] }] })).toBe("fine");
  });

  it("RF-PN-13: more elements than the limit, with the limit", () => {
    expect(checkModel(long, { ...defaultBpmnLimits, maxElements: 16 })).toBeNull();
    expect(checkModel(long, { ...defaultBpmnLimits, maxElements: 15 })).toMatchObject({
      code: "too_many_elements",
      limit: 15,
    });
  });

  it("S6 SRV-1 RF-PN-13: up to 50 lanes; one more is refused, with the limit", () => {
    const lanes = (count: number): BpmnModel => ({
      ...long,
      participants: [
        {
          ...pool,
          lanes: Array.from({ length: count }, (_, n) => ({
            id: `L${n}`,
            name: "",
            height: pool.bounds.height / count,
          })),
        },
      ],
    });
    expect(codeOf(lanes(50))).toBe("fine");
    expect(checkModel(lanes(51), defaultBpmnLimits)).toMatchObject({ code: "too_many_lanes", limit: 50 });
  });

  it("RF-PN-03: a second participant", () => {
    expect(codeOf({ ...long, participants: [pool, { ...pool, id: "Pool2", lanes: [] }] })).toBe(
      "too_many_participants",
    );
  });

  it.each([
    ["an id the module cannot keep", { ...simple, nodes: [{ ...start, id: "1" }, task] }],
    ["an id ending like a drawing's", { ...simple, nodes: [start, { ...task, id: "T_di" }] }],
    ["a repeated id", { ...simple, flows: [{ ...testFlow("T", start, task) }] }],
    ["a name of 201 letters", { ...simple, nodes: [{ ...start, name: "a".repeat(201) }, task] }],
    [
      "a flow name with a control character",
      { ...simple, flows: [{ ...testFlow("F", start, task), name: "a\u0001" }] },
    ],
    [
      "a lane name of 201 letters",
      { ...long, participants: [{ ...pool, lanes: [{ id: "La", name: "a".repeat(201), height: 400 }] }] },
    ],
    ["an annotation of 1001 letters", { ...simple, annotations: [{ ...note, text: "a".repeat(1001) }] }],
    [
      "a size that is not a number",
      { ...simple, nodes: [start, { ...task, bounds: { ...task.bounds, width: Number.NaN } }] },
    ],
    ["a size below 0", { ...simple, annotations: [{ ...note, bounds: { ...note.bounds, height: -1 } }] }],
    [
      "a label off the map",
      { ...simple, nodes: [{ ...start, label: { x: Infinity, y: 0, width: 1, height: 1 } }, task] },
    ],
    [
      "a lane height below 0",
      { ...long, participants: [{ ...pool, lanes: [{ id: "La", name: "", height: -400 }] }] },
    ],
    [
      "a point that is not a number",
      {
        ...simple,
        flows: [
          {
            ...testFlow("F", start, task),
            waypoints: [
              { x: 0, y: Number.NaN },
              { x: 1, y: 1 },
            ],
          },
        ],
      },
    ],
    ["a flow to a missing node", { ...simple, flows: [{ ...testFlow("F", start, task), target: "Nobody" }] }],
    [
      "a flow from a missing node",
      { ...simple, flows: [{ ...testFlow("F", start, task), source: "Nobody" }] },
    ],
    [
      "a flow with one point",
      { ...simple, flows: [{ ...testFlow("F", start, task), waypoints: [{ x: 0, y: 0 }] }] },
    ],
    [
      "an association to a missing element",
      { ...simple, annotations: [note], associations: [{ ...link, element: "Nobody" }] },
    ],
    [
      "an association of a missing annotation",
      { ...simple, annotations: [note], associations: [{ ...link, annotation: "T" }] },
    ],
    [
      "an association with one point",
      { ...simple, annotations: [note], associations: [{ ...link, waypoints: [] }] },
    ],
    [
      "a node outside the participant",
      { ...long, participants: [{ ...pool, lanes: [], bounds: { ...pool.bounds, x: 200 } }] },
    ],
    [
      "a node outside every lane",
      { ...long, participants: [{ ...pool, lanes: [{ id: "La", name: "", height: 200 }] }] },
    ],
  ])("RF-PN-19: %s breaks the model", (_, model) => {
    expect(codeOf(model)).toBe("broken_diagram");
  });

  it("RF-PN-03: an association may join a flow, and texts may break lines", () => {
    const named = { ...simple, nodes: [{ ...start, name: "Llega\tun\r\ncliente" }, task] };
    expect(codeOf({ ...named, annotations: [note], associations: [{ ...link, element: "F" }] })).toBe("fine");
  });
});

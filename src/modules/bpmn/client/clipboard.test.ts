// RF-PN-05, «copiarlos y pegarlos» (ADR-0051 §3): the chosen elements and the lines between them, 20 px further each
// time, with new ids.
import { describe, expect, it } from "vitest";
import type { BpmnModel } from "../shared/types";
import { clipboard } from "./clipboard";
import { expectValid, pooledProcess, simpleProcess } from "./editorFixtures";

const idsOf = (model: Omit<BpmnModel, "participants">) =>
  [...model.nodes, ...model.flows, ...model.annotations, ...model.associations].map(({ id }) => id);

describe("clipboard (RF-PN-05)", () => {
  it.each([
    {
      what: "the flows between two chosen nodes",
      ids: ["Start", "Task"],
      copied: ["Start", "Task", "Flow_a"],
    },
    { what: "no flow with an end left out", ids: ["Task", "Flow_b"], copied: ["Task"] },
    { what: "a note with its association", ids: ["Task", "Note"], copied: ["Task", "Note", "Link"] },
    { what: "no association with its note left out", ids: ["Task", "Link"], copied: ["Task"] },
    { what: "no association with its element left out", ids: ["Note"], copied: ["Note"] },
  ])("copies $what", ({ ids, copied }) => {
    expect(idsOf(clipboard.copy(simpleProcess(), ids))).toEqual(copied);
  });

  it("pastes 20 px right and down, with new ids and every reference following", () => {
    const model = simpleProcess();
    const clip = clipboard.copy(model, ["Start", "Task", "Note"]);
    const pasted = clipboard.paste(model, clip);
    expect(pasted.ids).toEqual(["StartEvent_1", "Task_1", "TextAnnotation_1"]);
    expect(pasted.model.nodes.slice(3).map(({ id, bounds }) => [id, bounds.x, bounds.y])).toEqual([
      ["StartEvent_1", 102, 102],
      ["Task_1", 220, 80],
    ]);
    expect(pasted.model.flows.at(-1)).toMatchObject({
      id: "Flow_1",
      source: "StartEvent_1",
      target: "Task_1",
      waypoints: [
        { x: 138, y: 120 },
        { x: 220, y: 120 },
      ],
    });
    expect(pasted.model.associations.at(-1)).toMatchObject({
      id: "Association_1",
      annotation: "TextAnnotation_1",
      element: "Task_1",
    });
    expect(pasted.model.nodes.slice(0, 3)).toEqual(model.nodes);
    expectValid(pasted.model);
  });

  it("pastes the next copy 20 px further", () => {
    const model = simpleProcess();
    const first = clipboard.paste(model, clipboard.copy(model, ["Task"]));
    const second = clipboard.paste(first.model, first.clip);
    expect(second.model.nodes.at(-1)).toMatchObject({ id: "Task_2", bounds: { x: 240, y: 100 } });
    expectValid(second.model);
  });

  it("keeps an event's name under it", () => {
    const base = simpleProcess();
    const label = { x: 380, y: 125, width: 40, height: 14 };
    const model = {
      ...base,
      nodes: base.nodes.map((node) => (node.id === "End" ? { ...node, label } : node)),
    };
    const flowLabel = { x: 150, y: 80, width: 20, height: 14 };
    const named = { ...model, flows: model.flows.map((flow) => ({ ...flow, label: flowLabel })) };
    const pasted = clipboard.paste(named, clipboard.copy(named, ["Task", "End"]));
    expect(pasted.model.nodes.at(-1)?.label).toEqual({ x: 400, y: 145, width: 40, height: 14 });
    expect(pasted.model.flows.at(-1)?.label).toEqual({ x: 170, y: 100, width: 20, height: 14 });
  });

  it("grows the participant to hold what is pasted past its edge (RF-PN-03)", () => {
    const model = pooledProcess();
    const clip = clipboard.copy(model, ["Store"]);
    const far = {
      ...clip,
      nodes: clip.nodes.map((node) => ({ ...node, bounds: { ...node.bounds, x: 600 } })),
    };
    const pasted = clipboard.paste(model, far);
    expect(pasted.model.participants[0]?.bounds.width).toBe(740);
    expectValid(pasted.model);
  });
});

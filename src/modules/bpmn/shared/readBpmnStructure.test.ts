// What readBpmn refuses once the XML is read (RF-PN-11, RF-PN-13, CU-22, ADR-0051 §6, steps 4 and 5): a process and
// its participant that do not match, a drawing missing or broken, connections the rules forbid, too many elements.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "./bpmnLimits";
import { goodFiles } from "./fileFixtures";
import { readBpmn } from "./readBpmn";
import type { BpmnLimits, BpmnRefusal } from "./types";

const refusalOf = (source: string | Uint8Array, limits: BpmnLimits = defaultBpmnLimits): BpmnRefusal => {
  const result = readBpmn(source, limits);
  if (!("code" in result)) throw new Error("The file was read");
  return result;
};
const codeOf = (source: string | Uint8Array): string => refusalOf(source).code;
const task = goodFiles["task.bpmn"] ?? "";
const lanes = goodFiles["participant-lanes.bpmn"] ?? "";
const annotation = goodFiles["text-annotation.bpmn"] ?? "";

describe("readBpmn refuses a file that does not hold together (ADR-0051 §6, steps 4 and 5)", () => {
  const drawingOf = (id: string): RegExp =>
    new RegExp(`<bpmndi:BPMN(Shape|Edge) id="${id}_di"[\\s\\S]*?</bpmndi:BPMN(Shape|Edge)>`);

  it("RF-PN-11: a process missing, two processes, or a participant of another process", () => {
    expect(codeOf(task.replace(/<bpmn:process[\s\S]*<\/bpmn:process>/, ""))).toBe("broken_diagram");
    expect(codeOf(task.replace("<bpmn:process", '<bpmn:process id="Otro" /><bpmn:process'))).toBe(
      "too_many_participants",
    );
    expect(codeOf(lanes.replace('processRef="Process_0a1"', 'processRef="Otro"'))).toBe("broken_diagram");
  });

  it("RF-PN-11: lanes without a participant break the file", () => {
    const withoutParticipant = lanes
      .replace(/<bpmn:collaboration[\s\S]*<\/bpmn:collaboration>/, "")
      .replace(drawingOf("Participant_local"), "");
    expect(codeOf(withoutParticipant)).toBe("broken_diagram");
  });

  it("RF-PN-11: without its drawing, or with an element left undrawn, the file has no drawing", () => {
    expect(codeOf(task.replace(/<bpmndi:BPMNDiagram[\s\S]*<\/bpmndi:BPMNDiagram>/, ""))).toBe(
      "no_diagram_drawing",
    );
    expect(codeOf(task.replace(drawingOf("Activity_cobrar"), ""))).toBe("no_diagram_drawing");
    expect(codeOf(task.replace(drawingOf("Flow_2"), ""))).toBe("no_diagram_drawing");
    expect(codeOf(lanes.replace(drawingOf("Lane_deposito"), ""))).toBe("no_diagram_drawing");
    expect(codeOf(annotation.replace(drawingOf("TextAnnotation_efectivo"), ""))).toBe("no_diagram_drawing");
  });

  it("RF-PN-11: a broken drawing: a bad number, a shape without bounds, two drawings of one element, one of none", () => {
    expect(codeOf(task.replace('x="240" y="80"', 'x="doscientos" y="80"'))).toBe("broken_diagram");
    expect(codeOf(task.replace('<di:waypoint x="188" y="120" />', '<di:waypoint x="188" />'))).toBe(
      "broken_diagram",
    );
    expect(codeOf(task.replace('<dc:Bounds x="240" y="80" width="100" height="80" />', ""))).toBe(
      "broken_diagram",
    );
    const shape = task.match(drawingOf("Activity_cobrar"))?.[0] ?? "";
    expect(codeOf(task.replace(shape, shape + shape))).toBe("broken_diagram");
    expect(codeOf(task.replace(shape, shape + shape.replaceAll("Activity_cobrar", "Activity_borrada")))).toBe(
      "broken_diagram",
    );
    expect(codeOf(task.replace('<di:waypoint x="188" y="120" />', ""))).toBe("broken_diagram");
  });

  it("CU-22: a flow into a start event, or an association that joins no annotation or two, breaks the file", () => {
    const intoStart = task.replace(
      'sourceRef="Activity_cobrar" targetRef="Event_fin"',
      'sourceRef="Activity_cobrar" targetRef="StartEvent_1"',
    );
    expect(codeOf(intoStart)).toBe("broken_diagram");
    expect(
      codeOf(annotation.replace('targetRef="TextAnnotation_efectivo"', 'targetRef="Activity_cobrar"')),
    ).toBe("broken_diagram");
    expect(
      codeOf(annotation.replace('sourceRef="Activity_cobrar"', 'sourceRef="TextAnnotation_efectivo"')),
    ).toBe("broken_diagram");
  });

  it("RF-PN-13: more elements than the limit", () => {
    expect(refusalOf(task, { ...defaultBpmnLimits, maxElements: 4 })).toEqual({
      code: "too_many_elements",
      message: "The diagram has more elements than allowed: 4",
      limit: 4,
    });
    expect("model" in readBpmn(task, { ...defaultBpmnLimits, maxElements: 5 })).toBe(true);
  });

  it("ADR-0051 §6: a fault that is not a refusal is not hidden", () => {
    const failing = { ...defaultBpmnLimits };
    Object.defineProperty(failing, "maxElements", {
      get: () => {
        throw new Error("a fault");
      },
    });
    expect(() => readBpmn(task, failing)).toThrow("a fault");
  });
});

describe("readBpmn refuses elements without their ids or references (ADR-0051 §6)", () => {
  it.each([
    [
      "a node without id",
      task.replace('<bpmn:task id="Activity_cobrar"', "<bpmn:task"),
      "no_diagram_drawing",
    ],
    [
      "an annotation without id",
      annotation.replace('<bpmn:textAnnotation id="TextAnnotation_efectivo"', "<bpmn:textAnnotation"),
      "no_diagram_drawing",
    ],
    ["a flow without its source", task.replace('sourceRef="StartEvent_1" ', ""), "broken_diagram"],
    ["a flow without its target", task.replace(' targetRef="Event_fin"', ""), "broken_diagram"],
    ["a participant without its process", lanes.replace(' processRef="Process_0a1"', ""), "broken_diagram"],
    [
      "an association without its ends",
      annotation.replace(
        /<bpmn:association id="Association_1"[^>]*>/,
        '<bpmn:association id="Association_1" />',
      ),
      "broken_diagram",
    ],
    [
      "an association without id",
      annotation.replace('<bpmn:association id="Association_2" ', "<bpmn:association "),
      "no_diagram_drawing",
    ],
    ["a drawing of no element", task.replace(' bpmnElement="Activity_cobrar"', ""), "no_diagram_drawing"],
  ])("RF-PN-11: %s", (_, source, code) => {
    expect(codeOf(source)).toBe(code);
  });
});

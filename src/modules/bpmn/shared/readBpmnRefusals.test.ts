// What readBpmn refuses (RF-PN-04, RF-PN-11, RF-PN-13, RF-PN-19, ADR-0051 §6): every bad file with its code, and the
// checks of the text and the XML, which read no other file and never grow what they read.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "./bpmnLimits";
import { badFiles, goodFiles } from "./fileFixtures";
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

describe("readBpmn refuses the bad files", () => {
  it.each([
    ["doctype-external-entity.bpmn", "doctype_not_allowed"],
    ["nested-entities.bpmn", "doctype_not_allowed"],
    ["processing-instruction.bpmn", "doctype_not_allowed"],
    ["deep-nesting.bpmn", "broken_diagram"],
    ["no-drawing.bpmn", "no_diagram_drawing"],
    ["broken-references.bpmn", "broken_diagram"],
    ["repeated-ids.bpmn", "broken_diagram"],
    ["other-xml.xml", "not_bpmn"],
    ["timer-and-subprocess.bpmn", "unsupported_elements"],
    ["two-participants.bpmn", "too_many_participants"],
    ["nested-lanes.bpmn", "nested_lanes"],
  ])("RF-PN-11, RF-PN-19: %s → %s", (name, code) => {
    expect(codeOf(badFiles[name] ?? "")).toBe(code);
  });

  it("ADR-0051 §6: every bad file is in the table above", () => {
    expect(Object.keys(badFiles)).toHaveLength(11);
  });

  it("RF-PN-11: the elements it does not draw, named by key and counted, in the order of the file", () => {
    expect(refusalOf(badFiles["timer-and-subprocess.bpmn"] ?? "")).toEqual({
      code: "unsupported_elements",
      message: "The file has elements this editor does not draw: timerEvent (2), subProcess (1)",
      elements: [
        { element: "timerEvent", count: 2 },
        { element: "subProcess", count: 1 },
      ],
    });
  });

  it("RF-PN-04: message flows, other events and gateways, data and vertical participants are not drawn", () => {
    const process = (inside: string): string =>
      task.replace('<bpmn:sequenceFlow id="Flow_1"', `${inside}<bpmn:sequenceFlow id="Flow_1"`);
    const elementsOf = (source: string) => refusalOf(source).elements?.map(({ element }) => element);
    expect(elementsOf(process('<bpmn:intermediateCatchEvent id="i" />'))).toEqual(["intermediateCatchEvent"]);
    expect(elementsOf(process('<bpmn:inclusiveGateway id="g" /><bpmn:dataObject id="d" />'))).toEqual([
      "inclusiveGateway",
      "dataObject",
    ]);
    expect(
      elementsOf(task.replace("</bpmn:task>", "<bpmn:standardLoopCharacteristics /></bpmn:task>")),
    ).toEqual(["standardLoopCharacteristics"]);
    expect(
      elementsOf(lanes.replace("</bpmn:collaboration>", '<bpmn:messageFlow id="m" /></bpmn:collaboration>')),
    ).toEqual(["messageFlow"]);
    expect(elementsOf(task.replace("<bpmn:process", '<bpmn:message id="msg" /><bpmn:process'))).toEqual([
      "message",
    ]);
    expect(
      elementsOf(
        lanes.replace(
          'bpmnElement="Participant_local" isHorizontal="true"',
          'bpmnElement="Participant_local" isHorizontal="false"',
        ),
      ),
    ).toEqual(["verticalParticipant"]);
    expect(
      elementsOf(
        lanes.replace(
          'bpmnElement="Lane_deposito" isHorizontal="true"',
          'bpmnElement="Lane_deposito" isHorizontal="false"',
        ),
      ),
    ).toEqual(["verticalParticipant"]);
  });
});

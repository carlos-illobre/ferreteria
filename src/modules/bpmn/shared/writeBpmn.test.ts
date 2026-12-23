// writeBpmn (RF-PN-10, RF-PN-20, ADR-0051 §2): the standard parts in a fixed order, only the four namespaces, lanes
// listing their nodes, any text escaped, and the same text for the same model.
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "./bpmnLimits";
import { emptyModel } from "./emptyModel";
import { longProcess } from "./modelFixtures";
import { readBpmn } from "./readBpmn";
import type { BpmnModel } from "./types";
import { writeBpmn } from "./writeBpmn";

const long = longProcess(2);
const written = writeBpmn(long, "Ferrebress");
const modelOf = (xml: string): BpmnModel | null => {
  const result = readBpmn(xml, defaultBpmnLimits);
  return "model" in result ? result.model : null;
};

describe("writeBpmn", () => {
  it("RF-PN-20: only the MODEL, BPMNDI, DC and DI namespaces, with the host as exporter", () => {
    expect(
      [...written.matchAll(/xmlns:(\w+)="([^"]+)"/g)].map(([, prefix, uri]) => `${prefix} ${uri}`),
    ).toEqual([
      "bpmn http://www.omg.org/spec/BPMN/20100524/MODEL",
      "bpmndi http://www.omg.org/spec/BPMN/20100524/DI",
      "dc http://www.omg.org/spec/DD/20100524/DC",
      "di http://www.omg.org/spec/DD/20100524/DI",
    ]);
    expect(written).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<bpmn:definitions /);
    expect(written).toContain('exporter="Ferrebress"');
  });

  it("RF-PN-10: the collaboration, the process with its lanes, nodes and flows, then the drawing", () => {
    const order = [...written.matchAll(/^ {2,4}<(bpmn[a-z]*:\w+)/gm)].map(([, name]) => name);
    expect(order).toEqual([
      "bpmn:collaboration",
      "bpmn:participant",
      "bpmn:process",
      "bpmn:laneSet",
      "bpmn:startEvent",
      "bpmn:task",
      "bpmn:task",
      "bpmn:endEvent",
      "bpmn:sequenceFlow",
      "bpmn:sequenceFlow",
      "bpmn:sequenceFlow",
      "bpmn:textAnnotation",
      "bpmn:association",
      "bpmndi:BPMNDiagram",
      "bpmndi:BPMNPlane",
    ]);
    expect(written).toContain('<bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Collaboration_1">');
    expect(written).toContain('<bpmndi:BPMNShape id="Pool_di" bpmnElement="Pool" isHorizontal="true">');
  });

  it("RF-PN-03: each lane lists the nodes whose centre it holds; a node lists its flows in and out", () => {
    const lane = (id: string): string[] =>
      [
        ...(written.match(new RegExp(`<bpmn:lane id="${id}"[\\s\\S]*?</bpmn:lane>`))?.[0] ?? "").matchAll(
          /<bpmn:flowNodeRef>(\w+)</g,
        ),
      ].map(([, ref]) => ref ?? "");
    expect(lane("Lane_a")).toEqual(["Start", "Task_0", "End"]);
    expect(lane("Lane_b")).toEqual(["Task_1"]);
    expect(written).toMatch(
      /<bpmn:task id="Task_0" name="[^"]+">\s*<bpmn:incoming>Flow_0<\/bpmn:incoming>\s*<bpmn:outgoing>Flow_1</,
    );
  });

  it("RF-PN-03: without a participant there is no collaboration and the drawing is of the process", () => {
    const plain = writeBpmn(emptyModel(), "Ferrebress");
    expect(plain).not.toContain("collaboration");
    expect(plain).not.toContain("laneSet");
    expect(plain).toContain('<bpmndi:BPMNPlane id="BPMNPlane_1" bpmnElement="Process_1">');
    expect(plain).toContain('<bpmn:startEvent id="StartEvent_1" />');
    expect(modelOf(plain)).toEqual(emptyModel());
  });

  it("RF-PN-03: an exclusive gateway shows its mark; a participant without lanes has no lane set", () => {
    const gateway = {
      ...emptyModel(),
      nodes: [{ ...emptyModel().nodes[0], kind: "exclusive" as const }],
    } as BpmnModel;
    expect(writeBpmn(gateway, "x")).toContain('bpmnElement="StartEvent_1" isMarkerVisible="true"');
    const pool = long.participants.map((participant) => ({ ...participant, lanes: [] }));
    const withoutLanes = writeBpmn({ ...long, participants: pool }, "x");
    expect(withoutLanes).toContain("bpmn:participant");
    expect(withoutLanes).not.toContain("laneSet");
  });

  it("RF-PN-19, RF-PN-20: quotes, markup, tabs and line breaks are escaped and read back the same", () => {
    const tricky = '  «Cobrar» & "envolver"\n<b>\ten caja</b>\r\n ';
    const model: BpmnModel = {
      ...long,
      nodes: long.nodes.map((node) => ({ ...node, name: tricky })),
      annotations: long.annotations.map((note) => ({ ...note, text: tricky })),
    };
    const xml = writeBpmn(model, 'Pruebas "& <otro>"');
    expect(xml).toContain('exporter="Pruebas &quot;&amp; &lt;otro&gt;&quot;"');
    expect(xml).toContain(
      'name="  «Cobrar» &amp; &quot;envolver&quot;&#10;&lt;b&gt;&#9;en caja&lt;/b&gt;&#13;&#10; "',
    );
    expect(modelOf(xml)).toEqual(model);
    expect(writeBpmn(model, 'Pruebas "& <otro>"')).toBe(xml);
  });

  it("RF-PN-20: an annotation of blanks only, or empty, reads back the same", () => {
    for (const text of ["   ", ""]) {
      const model = { ...long, annotations: long.annotations.map((note) => ({ ...note, text })) };
      expect(modelOf(writeBpmn(model, "x"))?.annotations[0]?.text).toBe(text);
    }
  });
});

// The safety checks of readBpmn (RF-PN-13, RF-PN-19, ADR-0051 §6, steps 1 to 3): the size, the text and the XML,
// checked without reading other files nor expanding entities, with a file's depth and texts bounded.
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
const isRead = (source: string): boolean => "model" in readBpmn(source, defaultBpmnLimits);
const task = goodFiles["task.bpmn"] ?? "";
const annotation = goodFiles["text-annotation.bpmn"] ?? "";

describe("readBpmn checks the text before reading it (RF-PN-19)", () => {
  it("RF-PN-13: a file over the size is refused, as text or as bytes, before anything else", () => {
    const limits = { ...defaultBpmnLimits, maxBytes: 1000 };
    expect(refusalOf(task, limits)).toEqual({
      code: "diagram_too_large",
      message: "The diagram is larger than allowed, in bytes: 1000",
      limit: 1000,
    });
    expect(refusalOf(new TextEncoder().encode(task), limits).code).toBe("diagram_too_large");
    const exact = { ...defaultBpmnLimits, maxBytes: new TextEncoder().encode(task).length };
    expect("model" in readBpmn(task, exact)).toBe(true);
  });

  it("RF-PN-19: invalid UTF-8, a NUL or another control character, or a lone surrogate is not a BPMN file", () => {
    const bytes = new TextEncoder().encode(task);
    expect(codeOf(new Uint8Array([...bytes.slice(0, 100), 0xc3, 0x28, ...bytes.slice(100)]))).toBe(
      "not_bpmn",
    );
    expect(codeOf(task.replace("Cobrar", "Cob\u0000rar"))).toBe("not_bpmn");
    expect(codeOf(task.replace("Cobrar", "Cob\u0007rar"))).toBe("not_bpmn");
    expect(codeOf(task.replace("Cobrar", "Cob\uD800rar"))).toBe("not_bpmn");
    expect(codeOf(task.replace("Cobrar", "Cob\uFFFErar"))).toBe("not_bpmn");
  });

  it("RF-PN-19: DOCTYPE, ENTITY, any markup declaration and any processing instruction but the first are refused", () => {
    expect(codeOf(task.replace("<bpmn:process", "<!doctype x><bpmn:process"))).toBe("doctype_not_allowed");
    expect(codeOf(task.replace("<bpmn:process", '<!ENTITY a "b"><bpmn:process'))).toBe("doctype_not_allowed");
    expect(codeOf(task.replace("<bpmn:process", "<!ELEMENT x ANY><bpmn:process"))).toBe(
      "doctype_not_allowed",
    );
    expect(codeOf(task.replace("<bpmn:process", "<?php echo 1 ?><bpmn:process"))).toBe("doctype_not_allowed");
    expect(codeOf(`${task}<?xml version="1.0"?>`)).toBe("doctype_not_allowed");
    const undeclared = task.replace('<?xml version="1.0" encoding="UTF-8"?>', "");
    expect(isRead(undeclared)).toBe(true);
  });

  it("RF-PN-19: text that is not XML, or only a comment, is not a BPMN file", () => {
    expect(codeOf("")).toBe("not_bpmn");
    expect(codeOf("hola, esto no es un diagrama")).toBe("not_bpmn");
    expect(codeOf("<!-- nada -->")).toBe("not_bpmn");
    expect(codeOf("<definitions />")).toBe("not_bpmn");
  });
});

describe("readBpmn checks the XML as it reads it (RF-PN-19)", () => {
  it("RF-PN-19: badly formed XML breaks the file: tags that do not match, two roots, a bad attribute", () => {
    expect(codeOf(task.replace("</bpmn:task>", "</bpmn:tarea>"))).toBe("broken_diagram");
    expect(codeOf(`${task}<otro />`)).toBe("broken_diagram");
    expect(codeOf(task.replace('name="Cobrar"', 'name="Cobrar" name="Otra"'))).toBe("broken_diagram");
    expect(codeOf(task.replace('name="Cobrar"', 'name="a&#0;b"'))).toBe("broken_diagram");
  });

  it("RF-PN-19: 8 levels deep fit, 9 do not, inside extensions too", () => {
    const deep = (levels: number): string =>
      task.replace(
        "<bpmn:incoming>Flow_1</bpmn:incoming>",
        `<bpmn:extensionElements xmlns:x="urn:x">${"<x:a>".repeat(levels)}${"</x:a>".repeat(levels)}</bpmn:extensionElements><bpmn:incoming>Flow_1</bpmn:incoming>`,
      );
    expect(isRead(deep(4))).toBe(true);
    expect(codeOf(deep(5))).toBe("broken_diagram");
  });

  it("RF-PN-19: a text or an attribute of 1000 letters fits; one of 1001 does not, wherever it is", () => {
    const text = (letters: number): string =>
      annotation.replace(/<bpmn:text>[^<]*<\/bpmn:text>/, `<bpmn:text>${"a".repeat(letters)}</bpmn:text>`);
    expect(isRead(text(1000))).toBe(true);
    expect(codeOf(text(1001))).toBe("broken_diagram");
    expect(codeOf(task.replace('name="Cobrar"', `name="Cobrar" other="${"a".repeat(1001)}"`))).toBe(
      "broken_diagram",
    );
    const foreign = `<bpmn:extensionElements xmlns:x="urn:x"><x:a>${"b".repeat(1001)}</x:a></bpmn:extensionElements>`;
    expect(codeOf(task.replace("<bpmn:incoming>Flow_1</bpmn:incoming>", foreign))).toBe("broken_diagram");
    const cdata = annotation.replace(
      /<bpmn:text>[^<]*<\/bpmn:text>/,
      `<bpmn:text><![CDATA[${"a".repeat(1001)}]]></bpmn:text>`,
    );
    expect(codeOf(cdata)).toBe("broken_diagram");
  });

  it("RF-PN-19: an entity it does not know stays as written, never expanded", () => {
    const result = readBpmn(task.replace('name="Cobrar"', 'name="&nbsp;&amp;"'), defaultBpmnLimits);
    expect("model" in result && result.model.nodes[1]?.name).toBe("&nbsp;&");
  });
});

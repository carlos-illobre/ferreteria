// S6 SRV-3, UI-8 (RF-PN-19, RF-PN-21, ADR-0051 §6 and §10): broken files built to make the reader slow are refused
// before saxen reads them, in well under the 200 ms of bpmn.checkMs: one tag of hundreds of KB (attributes without
// value, with odd names or repeated) and thousands of namespace declarations. Every good file passes. Without the
// machine's speed: each is refused in less time than a plain file of the same size is read (cpuFixtures).
import { describe, expect, it } from "vitest";
import { defaultBpmnLimits } from "./bpmnLimits";
import { fastestMs } from "./cpuFixtures";
import { goodFiles } from "./fileFixtures";
import { readBpmn } from "./readBpmn";

const head =
  '<?xml version="1.0" encoding="UTF-8"?><bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL">';
const filled = (part: (n: number) => string, bytes = 500 * 1024): string => {
  let body = "";
  for (let n = 0; body.length < bytes; n += 1) body += part(n);
  return `${head}${body}</bpmn:definitions>`;
};

const hostile = {
  "one tag with an attribute name of hundreds of KB": `${head}<a ${"!".repeat(500 * 1024)}="1"/></bpmn:definitions>`,
  "one tag with attributes without value": `${head}<a ${" x".repeat(250 * 1024)}/></bpmn:definitions>`,
  "one tag with the same attribute again and again": `${head}<a ${" a=1".repeat(120 * 1024)}/></bpmn:definitions>`,
  "thousands of namespace declarations": filled((n) => `<x xmlns:p${n}="urn:${n}" xmlns="z"/>`),
};

// A plain file of the same 500 KB: one task after another, read whole.
const plain = filled((n) => `<bpmn:task id="Task_${n}"/>`);

describe("S6 SRV-3: files built to be slow", () => {
  it.each(Object.entries(hostile))("S6 SRV-3 RF-PN-21: %s is refused, fast", (_, xml) => {
    let code = "";
    const ms = fastestMs(() => {
      const read = readBpmn(xml, defaultBpmnLimits);
      code = "code" in read ? read.code : "read";
    });
    expect(code).toBe("broken_diagram");
    expect(ms).toBeLessThan(fastestMs(() => readBpmn(plain, defaultBpmnLimits)));
  });

  it.each(Object.keys(goodFiles))("S6 SRV-3 RF-PN-11: the good file %s still passes", (name) => {
    expect("model" in readBpmn(goodFiles[name] ?? "", defaultBpmnLimits)).toBe(true);
  });
});

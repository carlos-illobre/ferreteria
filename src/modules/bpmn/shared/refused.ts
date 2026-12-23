// A refusal thrown from deep in the reader, caught once by readBpmn (RF-PN-11, RF-PN-19).
import { bpmnRefusal } from "./bpmnRefusal";
import type { BpmnRefusal, BpmnRefusalCode, UnsupportedElement } from "./types";

export class Refused extends Error {
  readonly refusal: BpmnRefusal;

  constructor(code: BpmnRefusalCode, elements?: UnsupportedElement[]) {
    const refusal = bpmnRefusal(code, elements ? { elements } : undefined);
    super(refusal.message);
    this.refusal = refusal;
  }
}

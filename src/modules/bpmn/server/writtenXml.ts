// What a save stores (RF-PN-19, ADR-0051 §5 step 1 and §6): the received file read and checked with the limits, then
// written again by writeBpmn, never the received text. The written text is measured too: it is what counts; and read
// again (S6 SRV-4), so what is stored can always be opened.
import { modelIds } from "../shared/modelIds";
import { readBpmn } from "../shared/readBpmn";
import { bpmnRefusal } from "../shared/bpmnRefusal";
import type { BpmnNotice } from "../shared/types";
import { writeBpmn } from "../shared/writeBpmn";
import { BpmnError } from "./bpmnError";
import type { BpmnWrite } from "./bpmnWrite";

export interface WrittenXml {
  xml: string;
  xmlBytes: number;
  xmlSha256: string;
  elements: number;
  notices: BpmnNotice[];
}

const sha256 = async (bytes: Uint8Array<ArrayBuffer>): Promise<string> => {
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join("");
};

export const writtenXml = async (
  { limits, exporter }: Pick<BpmnWrite, "limits" | "exporter">,
  source: string | Uint8Array,
): Promise<WrittenXml> => {
  const read = readBpmn(source, limits);
  if ("code" in read) throw BpmnError.ofFile(read);
  const xml = writeBpmn(read.model, exporter);
  const bytes = new TextEncoder().encode(xml);
  if (bytes.length > limits.maxBytes) {
    throw BpmnError.ofFile(bpmnRefusal("diagram_too_large", { limit: limits.maxBytes }));
  }
  const again = readBpmn(bytes, limits);
  if ("code" in again) throw BpmnError.ofFile(again);
  return {
    xml,
    xmlBytes: bytes.length,
    xmlSha256: await sha256(bytes),
    elements: modelIds(read.model).length,
    notices: read.notices,
  };
};

// The first checks of what arrives (RF-PN-19, ADR-0051 §6, steps 1 and 2), before any reading: the size, valid UTF-8
// with no control characters, and no DOCTYPE, entity nor processing instruction but the leading XML declaration.
// S6 SRV-3: no tag longer than tagMax (a good one, with its attributes of up to 1000 letters, is far shorter) and at
// most namespacesMax namespace declarations in the whole file, which saxen would read slowly. Gives the text without
// its byte order mark.
import { bpmnRefusal } from "./bpmnRefusal";
import { forbiddenCharacters } from "./forbiddenCharacters";
import type { BpmnRefusal } from "./types";

const declarationsOrEntities = /<!(DOCTYPE|ENTITY)/i;
const leadingDeclaration = /^<\?xml\s[^>]*\?>/;
const tagMax = 16 * 1024;
const namespacesMax = 50;
// Each try stops at the next < or >: the whole text is looked at once.
const longTag = new RegExp(`<[^<>]{${tagMax}}`);
const namespaceDeclaration = /\sxmlns(?::[^\s=]*)?\s*=/g;

const isTooHeavy = (text: string): boolean => {
  if (longTag.test(text)) return true;
  let count = 0;
  for (namespaceDeclaration.lastIndex = 0; namespaceDeclaration.exec(text);)
    if ((count += 1) > namespacesMax) return true;
  return false;
};

const decoded = (bytes: Uint8Array): string | null => {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
};

const sizeOf = (source: string | Uint8Array): number =>
  typeof source === "string" ? new TextEncoder().encode(source).length : source.length;

const checked = (text: string): string | BpmnRefusal => {
  if (forbiddenCharacters.test(text)) return bpmnRefusal("not_bpmn");
  const afterDeclaration = text.replace(leadingDeclaration, "");
  if (declarationsOrEntities.test(text) || afterDeclaration.includes("<?")) {
    return bpmnRefusal("doctype_not_allowed");
  }
  return isTooHeavy(text) ? bpmnRefusal("broken_diagram") : text;
};

export const sourceText = (source: string | Uint8Array, maxBytes: number): string | BpmnRefusal => {
  if (sizeOf(source) > maxBytes) return bpmnRefusal("diagram_too_large", { limit: maxBytes });
  const text = typeof source === "string" ? source : decoded(source);
  return text === null ? bpmnRefusal("not_bpmn") : checked(text.replace(/^\uFEFF/, ""));
};

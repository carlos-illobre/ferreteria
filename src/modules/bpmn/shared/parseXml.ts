// Reads the text into a small tree of the BPMN namespaces' elements with saxen (RF-PN-19, ADR-0051 §6, steps 2 and
// 3): at most 8 levels deep and 1000 letters per text or attribute; no DOCTYPE nor entity (saxen expands none).
// Elements and attributes of other namespaces are left out of the tree and noted (hasForeign); so are xsi's,
// quietly. Blanks between child elements go; a text keeps its own. Entities are decoded; texts stay plain text.
import { Parser } from "saxen";
import { bpmnNamespaces } from "./bpmnNamespaces";
import { bpmnRefusal } from "./bpmnRefusal";
import type { BpmnRefusal } from "./types";

export interface XmlElement {
  name: string;
  attrs: Record<string, string>;
  children: XmlElement[];
  text: string;
}

export interface ParsedXml {
  root: XmlElement;
  hasForeign: boolean;
}

const depthMax = 8;
const textMax = 1000;
const knownElement = /^(bpmn|bpmndi|dc|di):/;

interface Frame {
  element: XmlElement;
  isKept: boolean;
  hasChildren: boolean;
}

interface ParseState {
  stack: Frame[];
  root: XmlElement | null;
  hasForeign: boolean;
  refusal: BpmnRefusal | null;
}

const keptAttributes = (raw: Record<string, string>, decode: (text: string) => string, state: ParseState) => {
  const attrs: Record<string, string> = {};
  for (const [name, value] of Object.entries(raw)) {
    if (name === "xmlns" || /^(xmlns|xsi):/.test(name)) continue;
    if (name.includes(":")) state.hasForeign = true;
    else attrs[name] = decode(value);
  }
  return attrs;
};

const tooLong = (raw: Record<string, string>): boolean =>
  Object.values(raw).some(({ length }) => length > textMax);

const isRefused = (state: ParseState, raw: Record<string, string>): boolean =>
  state.stack.length >= depthMax || (state.root !== null && state.stack.length === 0) || tooLong(raw);

// An element is kept when it and all its parents are of the BPMN namespaces.
const isKeptChild = (state: ParseState, name: string): boolean => {
  const isKnown = knownElement.test(name);
  state.hasForeign ||= !isKnown;
  return isKnown && (state.stack.at(-1)?.isKept ?? true);
};

interface Tag {
  name: string;
  raw: Record<string, string>;
  decode: (text: string) => string;
}

// The blanks before a first child are layout, not text: they go.
const adopt = (state: ParseState, element: XmlElement, isKept: boolean): void => {
  const parent = state.stack.at(-1);
  if (!parent) {
    state.root = element;
    return;
  }
  if (!parent.hasChildren && !parent.element.text.trim()) parent.element.text = "";
  parent.hasChildren = true;
  if (isKept) parent.element.children.push(element);
};

const open = (state: ParseState, { name, raw, decode }: Tag): void => {
  if (isRefused(state, raw)) {
    state.refusal = bpmnRefusal("broken_diagram");
    return;
  }
  const isKept = isKeptChild(state, name);
  const element = { name, attrs: isKept ? keptAttributes(raw, decode, state) : {}, children: [], text: "" };
  adopt(state, element, isKept);
  state.stack.push({ element, isKept, hasChildren: false });
};

const addText = (state: ParseState, text: string): void => {
  const top = state.stack.at(-1);
  if (!top || (top.hasChildren && !text.trim())) return;
  top.element.text += text;
  if (top.element.text.length > textMax) state.refusal = bpmnRefusal("broken_diagram");
};

const parserFor = (state: ParseState): Parser => {
  const parser = new Parser().ns(
    Object.fromEntries(Object.entries(bpmnNamespaces).map(([k, uri]) => [uri, k])),
  );
  const refuse = (refusal: BpmnRefusal): void => {
    state.refusal ??= refusal;
    parser.stop();
  };
  const guarded = (step: () => void): void => {
    step();
    if (state.refusal) parser.stop();
  };
  parser
    .on("openTag", (name, attrs, decode) => guarded(() => open(state, { name, raw: attrs(), decode })))
    .on("closeTag", () => state.stack.pop())
    .on("text", (text, decode) => guarded(() => addText(state, decode(text))))
    .on("cdata", (text) => guarded(() => addText(state, text)))
    .on("attention", () => refuse(bpmnRefusal("doctype_not_allowed")))
    .on("error", () => refuse(bpmnRefusal(state.root ? "broken_diagram" : "not_bpmn")))
    .on("warn", () => refuse(bpmnRefusal("broken_diagram")));
  return parser;
};

export const parseXml = (text: string): ParsedXml | BpmnRefusal => {
  const state: ParseState = { stack: [], root: null, hasForeign: false, refusal: null };
  parserFor(state).parse(text);
  if (state.refusal) return state.refusal;
  return state.root ? { root: state.root, hasForeign: state.hasForeign } : bpmnRefusal("not_bpmn");
};

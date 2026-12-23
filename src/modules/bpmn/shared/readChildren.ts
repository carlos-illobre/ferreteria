// Walks an element's children with one handler per element the reader knows (ADR-0051 §2). Of the rest,
// documentation, extensions, conditions and anything outside the BPMN model are dropped and noted; any other BPMN
// element is not drawable and counted by its key: its name, or «timerEvent» for a timer definition.
import type { XmlElement } from "./parseXml";
import type { ReadParts } from "./readParts";

export type ChildHandlers = Record<string, (child: XmlElement) => void>;

const dropped = new Set(["bpmn:documentation", "bpmn:extensionElements", "bpmn:conditionExpression"]);

const otherChild = (child: XmlElement, parts: ReadParts): void => {
  if (dropped.has(child.name) || !child.name.startsWith("bpmn:")) {
    parts.hasForeign = true;
    return;
  }
  const key = child.name.slice("bpmn:".length).replace(/EventDefinition$/, "Event");
  parts.unsupported.set(key, (parts.unsupported.get(key) ?? 0) + 1);
};

export const readChildren = (element: XmlElement, handlers: ChildHandlers, parts: ReadParts): void => {
  for (const child of element.children) {
    const handler = handlers[child.name];
    if (handler) handler(child);
    else otherChild(child, parts);
  }
};

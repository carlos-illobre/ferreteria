// RF-PN-18 (ADR-0051 §3): how a screen reader says each element: its kind, its name, its lane and what follows it
// («Tarea «Cobrar», en Mostrador; sigue: Evento de fin «Vendido»»), in the host's words. A node says the nodes its
// flows reach; a flow, the node it reaches. Built once per model; each label only when it is asked for.
import { laneBounds } from "../shared/laneBounds";
import type { BpmnModel, BpmnNode } from "../shared/types";
import { boxHolds, centreOf } from "./boxGeometry";
import type { BpmnCanvasTexts } from "./canvasTexts";
import { fillText } from "./fillText";

type Labels = (id: string) => string;

// A name said on one line: its line breaks (Shift+Enter) and repeated spaces read as one space.
const spoken = (name: string): string => name.replace(/\s+/g, " ").trim();

const namedOf =
  (texts: BpmnCanvasTexts) =>
  (kind: string, name: string): string => {
    const said = spoken(name);
    return said ? fillText(texts.named, { kind, name: said }) : kind;
  };

const withNext = (texts: BpmnCanvasTexts, element: string, next: string[]): string =>
  next.length ? fillText(texts.next, { element, next: next.join(", ") }) : element;

const nodeLabels = (model: BpmnModel, texts: BpmnCanvasTexts): Map<string, () => string> => {
  const named = namedOf(texts);
  const nodes = new Map(model.nodes.map((node) => [node.id, node]));
  const lanes = model.participants.flatMap(laneBounds);
  const short = (id: string): string => {
    const node = nodes.get(id) as BpmnNode;
    return named(texts.kinds[node.kind], node.name);
  };
  const targets = new Map<string, string[]>();
  for (const { source, target } of model.flows) targets.set(source, [...(targets.get(source) ?? []), target]);
  const next = (id: string): string[] => (targets.get(id) ?? []).map(short);
  const inLane = (node: BpmnNode): string => {
    const element = short(node.id);
    const lane = lanes.find(({ bounds }) => boxHolds(bounds, centreOf(node.bounds)));
    const name = spoken(lane?.name ?? "");
    return name ? fillText(texts.inLane, { element, lane: name }) : element;
  };
  return new Map([
    ...model.nodes.map((node): [string, () => string] => [
      node.id,
      () => withNext(texts, inLane(node), next(node.id)),
    ]),
    ...model.flows.map((flow): [string, () => string] => [
      flow.id,
      () => withNext(texts, named(texts.kinds.flow, flow.name), [short(flow.target)]),
    ]),
  ]);
};

const otherLabels = (model: BpmnModel, texts: BpmnCanvasTexts): Map<string, () => string> => {
  const named = namedOf(texts);
  const { kinds } = texts;
  return new Map<string, () => string>([
    ...model.annotations.map((note): [string, () => string] => [
      note.id,
      () => named(kinds.annotation, note.text),
    ]),
    ...model.associations.map((link): [string, () => string] => [link.id, () => kinds.association]),
    ...model.participants.map((pool): [string, () => string] => [
      pool.id,
      () => named(kinds.participant, pool.name),
    ]),
    ...model.participants
      .flatMap((pool) => pool.lanes)
      .map((lane): [string, () => string] => [lane.id, () => named(kinds.lane, lane.name)]),
  ]);
};

// The label of each element of the model; an id that is not in it says nothing.
export const elementLabels = (model: BpmnModel, texts: BpmnCanvasTexts): Labels => {
  const labels = new Map([...nodeLabels(model, texts), ...otherLabels(model, texts)]);
  return (id) => labels.get(id)?.() ?? "";
};

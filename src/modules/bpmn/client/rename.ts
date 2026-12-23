// RF-PN-05, CU-22 step 4: writes the name of a node, a sequence flow, the participant or a lane, or the text of an
// annotation. It keeps what checkModel accepts: no characters XML forbids, up to 200 letters for a name and 1000 for
// an annotation. An event's or a gateway's name goes under its shape, in the box its lines take (labelLayout).
import { annotationTextMax, elementNameMax } from "../shared/diagramSchemas";
import { forbiddenCharacters } from "../shared/forbiddenCharacters";
import type { BpmnModel, BpmnNode, Bounds } from "../shared/types";
import { labelLayout } from "./labelLayout";
import { mapShared } from "./mapShared";
import { patchModel } from "./patchModel";
import { textMetrics } from "./textMetrics";

const forbidden = new RegExp(forbiddenCharacters.source, "gu");
const { labelLetters, letterWidth, lineHeight } = textMetrics;
const labelGap = 5;

// Cutting can leave half of a pair of surrogates, so the text is cleaned again after.
const cleaned = (text: string, max: number): string =>
  text.replace(forbidden, "").trim().slice(0, max).replace(forbidden, "");

const labelOf = ({ kind, bounds }: BpmnNode, name: string): Bounds | null => {
  const lines = labelLayout(name, labelLetters);
  if (kind === "task" || !lines.length) return null;
  const width = Math.max(...lines.map((line) => [...line].length)) * letterWidth;
  return {
    x: Math.round(bounds.x + (bounds.width - width) / 2),
    y: bounds.y + bounds.height + labelGap,
    width,
    height: lines.length * lineHeight,
  };
};

const named = <T extends { id: string; name: string }>(items: T[], id: string, name: string): T[] =>
  mapShared(items, (item) => (item.id === id ? { ...item, name } : item));

export const rename = (model: BpmnModel, id: string, text: string): BpmnModel => {
  const name = cleaned(text, elementNameMax);
  return patchModel(model, {
    nodes: mapShared(model.nodes, (node) =>
      node.id === id ? { ...node, name, label: labelOf(node, name) } : node,
    ),
    flows: named(model.flows, id, name),
    participants: mapShared(model.participants, (pool) => {
      const lanes = named(pool.lanes, id, name);
      return pool.id === id ? { ...pool, name } : lanes === pool.lanes ? pool : { ...pool, lanes };
    }),
    annotations: mapShared(model.annotations, (note) =>
      note.id === id ? { ...note, text: cleaned(text, annotationTextMax) } : note,
    ),
  });
};

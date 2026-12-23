// RF-PN-02, RF-PN-03, RNF-20: the whole drawing, in the order hitTest reads it from the top: the participant and its lanes,
// then the lines (flows, associations), then the nodes and the annotations. label: what each says (RF-PN-18,
// elementLabels), from the whole model, since what follows an element may be off the screen.
import type { JSX } from "preact";
import { memo } from "preact/compat";
import type { BpmnModel } from "../shared/types";
import { annotationParts } from "./shapes/annotationParts";
import { Line } from "./shapes/Line";
import { lineParts } from "./shapes/lineParts";
import { nodeParts } from "./shapes/nodeParts";
import { Pool } from "./shapes/Pool";
import { Shape } from "./shapes/Shape";
import type { ShapeLook } from "./shapes/shapeLook";

export interface DiagramMarks {
  chosen: string[];
  hovered: string | null;
  target: string | null;
}

const looker =
  ({ chosen, hovered, target }: DiagramMarks) =>
  (id: string): ShapeLook => {
    if (id === target) return "target";
    if (chosen.includes(id)) return "chosen";
    return id === hovered && target === null ? "hovered" : null;
  };

type LayerProps = DiagramMarks & { model: BpmnModel; label: (id: string) => string };

// Drawn again only when the model or a mark changes: moving or zooming the drawing draws nothing.
const Layer = ({ model, label, ...marks }: LayerProps): JSX.Element => {
  const look = looker(marks);
  const marked = (id: string) => ({ look: look(id), label: label(id) });
  const one = marks.chosen.length === 1 ? (marks.chosen[0] ?? null) : null;
  return (
    <g class="bpmnDiagram">
      {model.participants.map((pool) => (
        <Pool key={pool.id} pool={pool} chosen={one} hovered={marks.hovered} label={label} />
      ))}
      {model.flows.map((flow) => (
        <Line key={flow.id} element={flow} draw={lineParts.flow} {...marked(flow.id)} />
      ))}
      {model.associations.map((link) => (
        <Line key={link.id} element={link} draw={lineParts.association} {...marked(link.id)} />
      ))}
      {model.nodes.map((node) => (
        <Shape key={node.id} element={node} draw={nodeParts} {...marked(node.id)} />
      ))}
      {model.annotations.map((note) => (
        <Shape key={note.id} element={note} draw={annotationParts} {...marked(note.id)} />
      ))}
    </g>
  );
};

export const DiagramLayer = memo(Layer);

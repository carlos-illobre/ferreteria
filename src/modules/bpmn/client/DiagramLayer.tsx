// RF-PN-02, RF-PN-03, RNF-20: the whole drawing, in the order hitTest reads it from the top: the participant and its lanes,
// then the lines (flows, associations), then the nodes and the annotations.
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

type LayerProps = DiagramMarks & { model: BpmnModel };

// Drawn again only when the model or a mark changes: moving or zooming the drawing draws nothing.
const Layer = ({ model, ...marks }: LayerProps): JSX.Element => {
  const look = looker(marks);
  const one = marks.chosen.length === 1 ? (marks.chosen[0] ?? null) : null;
  return (
    <g class="bpmnDiagram">
      {model.participants.map((pool) => (
        <Pool key={pool.id} pool={pool} chosen={one} hovered={marks.hovered} />
      ))}
      {model.flows.map((flow) => (
        <Line key={flow.id} element={flow} draw={lineParts.flow} look={look(flow.id)} />
      ))}
      {model.associations.map((link) => (
        <Line key={link.id} element={link} draw={lineParts.association} look={look(link.id)} />
      ))}
      {model.nodes.map((node) => (
        <Shape key={node.id} element={node} draw={nodeParts} look={look(node.id)} />
      ))}
      {model.annotations.map((note) => (
        <Shape key={note.id} element={note} draw={annotationParts} look={look(note.id)} />
      ))}
    </g>
  );
};

export const DiagramLayer = memo(Layer);

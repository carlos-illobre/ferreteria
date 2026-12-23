// CU-22 steps 3 and 4: what the canvas draws over the diagram while working, in the drawing's place: the line being
// connected (to the pointer, or already routed to the element it would reach) and the element about to be placed,
// under the pointer.
import type { JSX } from "preact";
import type { BpmnModel } from "../shared/types";
import type { CanvasState } from "./canvasState";
import { connectRoute } from "./connectRoute";
import { annotationParts } from "./shapes/annotationParts";
import { lineParts } from "./shapes/lineParts";
import { nodeParts } from "./shapes/nodeParts";
import { SvgParts } from "./shapes/SvgParts";
import { shapeSizes } from "./shapeSizes";

const ConnectLine = ({ model, state }: { model: BpmnModel; state: CanvasState }): JSX.Element | null => {
  const { drag } = state;
  if (drag?.kind !== "connect") return null;
  const className = drag.target ? "bpmnConnecting bpmnIsReaching" : "bpmnConnecting";
  return <path class={className} d={lineParts.pathOf(connectRoute(model, drag))} />;
};

const Ghost = ({ state }: { state: CanvasState }): JSX.Element | null => {
  const { creating: kind, pointer } = state;
  if (!kind || !pointer) return null;
  const { width, height } = shapeSizes[kind];
  const bounds = { x: pointer.x - width / 2, y: pointer.y - height / 2, width, height };
  const parts =
    kind === "annotation"
      ? annotationParts({ id: "", text: "", bounds })
      : nodeParts({ id: "", kind, name: "", bounds, label: null });
  return (
    <g class={`bpmnGhost bpmnKind-${kind}`}>
      <SvgParts parts={parts} />
    </g>
  );
};

export const CanvasOverlay = ({ model, state }: { model: BpmnModel; state: CanvasState }): JSX.Element => (
  <g class="bpmnOverlay">
    <ConnectLine model={model} state={state} />
    <Ghost state={state} />
  </g>
);

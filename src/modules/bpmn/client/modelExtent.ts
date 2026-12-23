// The box that holds the whole drawing (RF-PN-05, «ajustar a la pantalla»): every shape, name and line. null for a
// model with nothing drawn.
import type { BpmnModel, Bounds } from "../shared/types";

const boxesOf = (model: BpmnModel): Bounds[] => [
  ...model.participants.map(({ bounds }) => bounds),
  ...model.nodes.flatMap(({ bounds, label }) => (label ? [bounds, label] : [bounds])),
  ...model.flows.flatMap(({ label }) => (label ? [label] : [])),
  ...model.annotations.map(({ bounds }) => bounds),
  ...[...model.flows, ...model.associations].flatMap(({ waypoints }) =>
    waypoints.map(({ x, y }) => ({ x, y, width: 0, height: 0 })),
  ),
];

export const modelExtent = (model: BpmnModel): Bounds | null => {
  const boxes = boxesOf(model);
  if (!boxes.length) return null;
  const left = Math.min(...boxes.map(({ x }) => x));
  const top = Math.min(...boxes.map(({ y }) => y));
  const right = Math.max(...boxes.map(({ x, width }) => x + width));
  const bottom = Math.max(...boxes.map(({ y, height }) => y + height));
  return { x: left, y: top, width: right - left, height: bottom - top };
};

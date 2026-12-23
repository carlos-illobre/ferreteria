// RNF-20, ADR-0051 §10: only what is on the screen, and a margin around it, is drawn, so moving a large drawing
// paints only what can be seen. The participant is always drawn; a node or an annotation by its box (with its name),
// a line by the box of its points. Lists keep their identity when all of them are seen (keepShared), so nothing is
// drawn again then.
import type { BpmnModel, Bounds, Point } from "../shared/types";
import { keepShared } from "./keepShared";
import { patchModel } from "./patchModel";
import { type ScreenSize, type Viewport, viewport } from "./viewport";

const margin = 200;

const overlaps = (a: Bounds, b: Bounds): boolean =>
  a.x <= b.x + b.width && b.x <= a.x + a.width && a.y <= b.y + b.height && b.y <= a.y + a.height;

const around = (points: Point[]): Bounds => {
  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return { x: left, y: top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
};

const seenArea = (view: Viewport, screen: ScreenSize): Bounds => {
  const from = viewport.toDrawing(view, { x: -margin, y: -margin });
  const to = viewport.toDrawing(view, { x: screen.width + margin, y: screen.height + margin });
  return { x: from.x, y: from.y, width: to.x - from.x, height: to.y - from.y };
};

export const visiblePart = (model: BpmnModel, view: Viewport, screen: ScreenSize): BpmnModel => {
  const area = seenArea(view, screen);
  const isSeen = (box: Bounds): boolean => overlaps(area, box);
  const withName = ({ bounds, label }: { bounds: Bounds; label: Bounds | null }): boolean =>
    isSeen(bounds) || (label !== null && isSeen(label));
  return patchModel(model, {
    nodes: keepShared(model.nodes, withName),
    annotations: keepShared(model.annotations, ({ bounds }) => isSeen(bounds)),
    flows: keepShared(
      model.flows,
      (flow) => isSeen(around(flow.waypoints)) || (flow.label !== null && isSeen(flow.label)),
    ),
    associations: keepShared(model.associations, ({ waypoints }) => isSeen(around(waypoints))),
  });
};

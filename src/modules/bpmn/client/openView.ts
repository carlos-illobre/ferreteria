// RF-PN-05, RF-PN-16: where a drawing opens. Fitted whole, unless that makes it smaller than the host's readable scale
// (on a phone, a wide process fitted whole leaves its names too small to read): then it opens at that scale, from its
// left edge where the start is, with the first start event in sight. «Ajustar» (viewport.fit) still shows it all.
import type { BpmnModel, Bounds } from "../shared/types";
import { modelExtent } from "./modelExtent";
import { type ScreenSize, type Viewport, viewport } from "./viewport";

const padding = 24;

// The middle height of the first start event (the leftmost), or of the whole drawing without one.
const startMiddle = (model: BpmnModel, extent: Bounds): number => {
  const starts = model.nodes.filter(({ kind }) => kind === "start").sort((a, b) => a.bounds.x - b.bounds.x);
  const start = starts[0]?.bounds ?? extent;
  return start.y + start.height / 2;
};

// Centred when it fits the height; else the start in the middle, without empty room above or below the drawing.
const topOf = (
  model: BpmnModel,
  extent: Bounds,
  { screen, scale }: { screen: ScreenSize; scale: number },
): number => {
  const height = extent.height * scale;
  if (height <= screen.height - 2 * padding) return (screen.height - height) / 2 - extent.y * scale;
  const wanted = screen.height / 2 - startMiddle(model, extent) * scale;
  const highest = padding - extent.y * scale;
  const lowest = screen.height - padding - (extent.y + extent.height) * scale;
  return Math.min(highest, Math.max(lowest, wanted));
};

export const openView = (model: BpmnModel, screen: ScreenSize, readable?: number): Viewport => {
  const fitted = viewport.fit(model, screen);
  const extent = modelExtent(model);
  if (!readable || !extent || fitted.scale >= readable) return fitted;
  const scale = Math.min(1, readable);
  return { x: padding - extent.x * scale, y: topOf(model, extent, { screen, scale }), scale };
};

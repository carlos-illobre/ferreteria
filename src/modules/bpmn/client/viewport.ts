// RF-PN-05, «acercar, alejar y ajustar a la pantalla» (ADR-0051 §3): where the drawing sits on the screen. A point of
// the drawing p is on the screen at p × scale + (x, y). Zooming keeps the point under the pointer (or between two
// fingers) still; fitting shows the whole drawing centred, never bigger than its real size.
import type { BpmnModel, Point } from "../shared/types";
import { modelExtent } from "./modelExtent";

export interface Viewport {
  x: number;
  y: number;
  scale: number;
}

export interface ScreenSize {
  width: number;
  height: number;
}

const minScale = 0.2;
const maxScale = 4;
const clampScale = (scale: number): number => Math.min(maxScale, Math.max(minScale, scale));

const toDrawing = ({ x, y, scale }: Viewport, screen: Point): Point => ({
  x: (screen.x - x) / scale,
  y: (screen.y - y) / scale,
});

const zoomAt = (view: Viewport, factor: number, screen: Point): Viewport => {
  const scale = clampScale(view.scale * factor);
  const point = toDrawing(view, screen);
  return { x: screen.x - point.x * scale, y: screen.y - point.y * scale, scale };
};

const panBy = (view: Viewport, by: Point): Viewport => ({ ...view, x: view.x + by.x, y: view.y + by.y });

const fit = (model: BpmnModel, screen: ScreenSize, padding = 24): Viewport => {
  const extent = modelExtent(model);
  if (!extent) return { x: padding, y: padding, scale: 1 };
  const room = (size: number, length: number): number => (size - 2 * padding) / Math.max(length, 1);
  const scale = clampScale(Math.min(1, room(screen.width, extent.width), room(screen.height, extent.height)));
  return {
    x: (screen.width - extent.width * scale) / 2 - extent.x * scale,
    y: (screen.height - extent.height * scale) / 2 - extent.y * scale,
    scale,
  };
};

export const viewport = { toDrawing, zoomAt, panBy, fit };

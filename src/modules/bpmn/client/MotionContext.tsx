// RF-PN-17, ADR-0014: what the shapes need to know to animate, without drawing again when it changes: whether motion
// is on, whether the diagram already opened and which ids it had (only what is added later grows in) and whether a
// drag is showing (a dragged shape follows the pointer, it does not glide). The canvas keeps one object and changes
// its fields.
import { createContext } from "preact";
import { useContext } from "preact/hooks";
import type { MotionNow } from "./canvasMotion";

export type CanvasMotionState = MotionNow;

export const CanvasMotionContext = createContext<CanvasMotionState>({
  isOn: false,
  isOpen: false,
  isDragging: false,
  known: new Set(),
});

export const useCanvasMotion = (): CanvasMotionState => useContext(CanvasMotionContext);

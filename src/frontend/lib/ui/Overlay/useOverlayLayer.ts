import type { RefObject } from "preact";
import { useRef } from "preact/hooks";
import { useExit } from "../useExit/useExit";
import { useLayer } from "../useLayer/useLayer";

export interface OverlayLayer {
  // The overlay's CSS module: its isIn and isOut classes.
  look: Readonly<Record<string, string>>;
  // When the copies that play the way out go away.
  ms: number;
  onClose: () => void;
}

// Esc closes the overlay; when it closes, the backdrop fades out and the box plays its way out
// (docs/ux/maqueta/kit/kit.css .is-out). Returns the ref for the backdrop.
export const useOverlayLayer = <T extends HTMLElement>(
  box: RefObject<T | null>,
  { look, ms, onClose }: OverlayLayer,
): RefObject<HTMLDivElement | null> => {
  const backdrop = useRef<HTMLDivElement>(null);
  useLayer(onClose);
  useExit(backdrop, { isIn: look["isIn"], ms });
  useExit(box, { isIn: look["isIn"], isOut: look["isOut"], ms });
  return backdrop;
};

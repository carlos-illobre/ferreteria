import { useEffect } from "preact/hooks";
import { isMotionReduced } from "../../motion/isMotionReduced";
import { isViewTransitionUpdating } from "../../motion/isViewTransitionUpdating";

const MS = 280;
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

// When the content of an open layer grows or shrinks (a field that appears, a step that changes),
// the layer eases to its new height instead of jumping (ADR-0014: any property that helps).
export const useSizeMorph = (ref: { current: HTMLElement | null }): void => {
  useEffect(() => {
    const layer = ref.current;
    if (!layer) return;
    let last = layer.offsetHeight;
    let running: Animation | null = null;
    const observer = new ResizeObserver(() => {
      if (running) return;
      const next = layer.offsetHeight;
      const from = last;
      last = next;
      if (from === next || isMotionReduced() || isViewTransitionUpdating()) return;
      running = layer.animate(
        [
          { height: `${from}px`, overflow: "clip" },
          { height: `${next}px`, overflow: "clip" },
        ],
        {
          duration: MS,
          easing: EASE,
        },
      );
      void running.finished.finally(() => {
        running = null;
        last = layer.offsetHeight;
      });
    });
    observer.observe(layer, { box: "border-box" });
    return () => observer.disconnect();
  }, []);
};

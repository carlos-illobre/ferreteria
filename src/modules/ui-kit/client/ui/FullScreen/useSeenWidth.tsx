// RF-GE-18: how wide the pages are seen, in dots, each time it changes: the full screen arrives, the phone turns, a pinch.
import { useLayoutEffect } from "preact/hooks";
import { pinchZoom } from "./pinchZoom";
import type { PinchBoxes } from "./usePinch";

const dotsOf = (element: Element): number => element.clientWidth * devicePixelRatio;

export const useSeenWidth = (
  { box, paper }: PinchBoxes,
  onWidth: ((dots: number) => void) | undefined,
): void =>
  useLayoutEffect(() => {
    const [around, seen] = [box.current, paper.current];
    if (!around || !seen || !onWidth) return undefined;
    const watcher = new ResizeObserver(() =>
      onWidth(pinchZoom.drawnWidth({ box: dotsOf(around), paper: dotsOf(seen) })),
    );
    watcher.observe(seen);
    return () => watcher.disconnect();
  }, []);

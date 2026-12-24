// S7 UI-2, UI-6: the height of the host's bands, published as --frame-bands, so the layers that cover the screen (a
// phone's page, the side panel, the gate) start under them and the bands stay in sight.
import type { RefObject } from "preact";
import { useEffect } from "preact/hooks";

// The browser tells each change of size (a band opening or closing, the window): no polling.
export const usePublishedHeight = (bands: RefObject<HTMLDivElement | null>): void => {
  useEffect(() => {
    const element = bands.current;
    if (!element) return;
    const root = document.documentElement.style;
    const observer = new ResizeObserver(() =>
      root.setProperty("--frame-bands", `${element.getBoundingClientRect().height}px`),
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.removeProperty("--frame-bands");
    };
  }, [bands]);
};

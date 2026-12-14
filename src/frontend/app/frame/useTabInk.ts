import { useLayoutEffect, useRef } from "preact/hooks";

// Moves the ink under the selected tab of the strip (at once while not yet placed).
const placeInk = (box: HTMLElement, isPlaced: boolean): boolean => {
  const tab = box.querySelector<HTMLElement>("[aria-selected=true]");
  const ink = box.querySelector<HTMLElement>("[data-ink]");
  if (!tab || !ink) return false;
  ink.style.transition = isPlaced ? "" : "none";
  ink.style.width = `${tab.offsetWidth}px`;
  ink.style.transform = `translateX(${tab.offsetLeft}px)`;
  return true;
};

// The filled pill under the active tab slides to it (docs/ux/maqueta/kit/frame.js placeInk): placed at
// once the first time, then it moves with its transition. It follows the tabs' size (fonts, width).
export const useTabInk = <T extends HTMLElement>(activeId: string): { strip: { current: T | null } } => {
  const strip = useRef<T>(null);
  const isPlaced = useRef(false);
  useLayoutEffect(() => {
    const box = strip.current;
    if (!box) return undefined;
    const place = (): void => {
      isPlaced.current = placeInk(box, isPlaced.current) || isPlaced.current;
    };
    const observer = new ResizeObserver(place);
    observer.observe(box);
    place();
    return () => observer.disconnect();
  }, [activeId]);
  return { strip };
};

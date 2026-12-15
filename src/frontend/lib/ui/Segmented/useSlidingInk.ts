import { useLayoutEffect, useRef } from "preact/hooks";

// Moves the ink under the chosen item of the box (at once while not yet placed).
const placeInk = (box: HTMLElement, chosen: string, isPlaced: boolean): boolean => {
  const item = box.querySelector<HTMLElement>(chosen);
  const ink = box.querySelector<HTMLElement>("[data-ink]");
  if (!item || !ink || !item.offsetWidth) return false;
  ink.style.transition = isPlaced ? "" : "none";
  ink.style.width = `${item.offsetWidth}px`;
  ink.style.transform = `translateX(${item.offsetLeft}px)`;
  return true;
};

// The filled pill under the chosen tab or option slides to it (docs/ux/maqueta/kit/frame.js placeInk):
// placed at once the first time, then it moves with its transition. It follows the items' size (fonts,
// width, a box shown later). `chosen` selects the item, e.g. "[aria-selected=true]".
export const useSlidingInk = <T extends HTMLElement>(
  activeKey: string,
  chosen: string,
): { box: { current: T | null } } => {
  const box = useRef<T>(null);
  const isPlaced = useRef(false);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const place = (): void => {
      isPlaced.current = placeInk(el, chosen, isPlaced.current) || isPlaced.current;
    };
    const observer = new ResizeObserver(place);
    observer.observe(el);
    place();
    return () => observer.disconnect();
  }, [activeKey, chosen]);
  return { box };
};

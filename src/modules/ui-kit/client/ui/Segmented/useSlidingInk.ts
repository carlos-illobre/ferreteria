// The filled pill under the chosen tab or option slides to it:
// placed at once the first time, then it moves with its transition. It follows the items' size (fonts,
// width, a box shown later). `chosen` selects the item, e.g. "[aria-selected=true]".
import { useLayoutEffect, useRef } from "preact/hooks";

// Whether the box's items wrap into more than one row (the phone's 2 by 2).
const isWrapped = (box: HTMLElement, ink: HTMLElement): boolean => {
  const items = [...box.children].filter(
    (child): child is HTMLElement => child instanceof HTMLElement && child !== ink,
  );
  return items.some((each) => each.offsetTop !== items[0]?.offsetTop);
};

// Where the ink goes in one row: across the box's height (its CSS insets), only moved sideways.
const inRow = (item: HTMLElement): Partial<CSSStyleDeclaration> => ({
  top: "",
  bottom: "",
  height: "",
  transform: `translateX(${item.offsetLeft}px)`,
});

// Where it goes when the items wrap: the chosen item's row only, so it never covers another row's item.
const inRows = (item: HTMLElement): Partial<CSSStyleDeclaration> => ({
  top: "0",
  bottom: "auto",
  height: `${item.offsetHeight}px`,
  transform: `translate(${item.offsetLeft}px, ${item.offsetTop}px)`,
});

// The ink's place under the item, in its row when the box's items wrap.
const inkPlace = (box: HTMLElement, ink: HTMLElement, item: HTMLElement): Partial<CSSStyleDeclaration> => ({
  width: `${item.offsetWidth}px`,
  ...(isWrapped(box, ink) ? inRows(item) : inRow(item)),
});

// Moves the ink under the chosen item of the box (at once while not yet placed).
const placeInk = (box: HTMLElement, chosen: string, isPlaced: boolean): boolean => {
  const item = box.querySelector<HTMLElement>(chosen);
  const ink = box.querySelector<HTMLElement>("[data-ink]");
  if (!item?.offsetWidth || !ink) return false;
  ink.style.transition = isPlaced ? "" : "none";
  Object.assign(ink.style, inkPlace(box, ink, item));
  return true;
};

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
    // The items too: in several rows the box keeps its size when one of them grows (a count that arrives).
    for (const each of [el, ...el.children]) observer.observe(each);
    place();
    return () => observer.disconnect();
  }, [activeKey, chosen]);
  return { box };
};

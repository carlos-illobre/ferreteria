// A long list drawn a few rows at a time: it asks for more when one near the end is seen, before the end itself, so
// whoever scrolls or goes down with the arrows never gets there. Another list starts from its top.
import type { RefObject } from "preact";
import { useEffect, useRef } from "preact/hooks";

export interface MoreRows {
  // The rows drawn: another array, other rows.
  rows: readonly unknown[];
  // Of all of them.
  total: number;
  // Another list (another search or filter).
  listKey: string;
  onMore: () => void;
}

// How many rows before the end more are asked for.
const AHEAD = 30;

const toTop = (rows: HTMLElement | null): void => {
  let box = rows;
  while (box && !box.scrollTop) box = box.parentElement;
  if (box) box.scrollTop = 0;
};

const watch = (drawn: Element[], onMore: () => void): (() => void) => {
  const watching = new IntersectionObserver((seen) => {
    if (seen.some(({ isIntersecting }) => isIntersecting)) onMore();
  });
  // The last one too: the scroll bar may jump over the others.
  for (const row of [...drawn.slice(-AHEAD, 1 - AHEAD), ...drawn.slice(-1)]) watching.observe(row);
  return () => watching.disconnect();
};

// The ref goes on what holds the rows (Table and List: rowsRef).
export const useMoreRows = <Holder extends HTMLElement>(more: MoreRows): RefObject<Holder> => {
  const holder = useRef<Holder>(null) as RefObject<Holder>;
  const { rows, total, listKey, onMore } = more;
  const last = useRef(listKey);
  useEffect(() => {
    if (last.current !== listKey) toTop(holder.current);
    last.current = listKey;
  }, [listKey]);
  useEffect(() => {
    const drawn = holder.current ? [...holder.current.children] : [];
    return drawn.length < total ? watch(drawn, onMore) : undefined;
  }, [rows, total]);
  return holder;
};

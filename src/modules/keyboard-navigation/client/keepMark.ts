// RF-TE-17: when the marked row goes away (deleted here, or by someone else), the mark goes to the one left in its place;
// when its whole list goes away, so does the mark.
import { isUsable } from "./layers";
import { allMarksIn, mark, onMark } from "./marks";

interface Kept {
  element: HTMLElement;
  list: Element;
  at: number;
}

const keep = (element: HTMLElement | null): Kept | null => {
  const list = element?.parentElement;
  return list ? { element, list, at: allMarksIn(list).indexOf(element) } : null;
};

const heirOf = ({ list, at }: Kept): HTMLElement | undefined => {
  const left = list.isConnected ? allMarksIn(list) : [];
  return left.slice(at).find(isUsable) ?? left.slice(0, at).reverse().find(isUsable);
};

// Returns how to stop.
export const keepMark = (): (() => void) => {
  let kept: Kept | null = null;
  const stop = onMark((now) => {
    kept = keep(now);
  });
  const look = (): void => {
    if (!kept || kept.element.isConnected) return;
    const heir = heirOf(kept);
    kept = null;
    if (heir) mark(heir);
  };
  const observer = new MutationObserver(look);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => {
    stop();
    observer.disconnect();
  };
};

// RF-TE-17: when the marked row goes away (deleted here, or by someone else), the mark goes to the one left in its place;
// when its whole list goes away, so does the mark.
import { mark, marked, marksIn } from "./marks";

interface Kept {
  element: HTMLElement;
  list: Element;
  at: number;
}

const keep = (element: HTMLElement | null): Kept | null => {
  const list = element?.parentElement;
  return list ? { element, list, at: marksIn(list).indexOf(element) } : null;
};

const heirOf = ({ list, at }: Kept): HTMLElement | undefined => {
  const left = list.isConnected ? marksIn(list) : [];
  return left[at] ?? left.at(-1);
};

// Returns how to stop.
export const keepMark = (): (() => void) => {
  let kept: Kept | null = null;
  const remember = (): void => {
    kept = keep(marked());
  };
  const look = (): void => {
    if (!kept || kept.element.isConnected) return;
    const heir = heirOf(kept);
    kept = null;
    if (heir) mark(heir);
  };
  document.addEventListener("keyboard:mark", remember);
  const observer = new MutationObserver(look);
  observer.observe(document.body, { childList: true, subtree: true });
  return () => {
    document.removeEventListener("keyboard:mark", remember);
    observer.disconnect();
  };
};

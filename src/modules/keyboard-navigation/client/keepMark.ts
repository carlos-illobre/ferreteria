// RF-TE-17: when the marked row goes away (deleted here, or by someone else), the mark goes to the one left in its place;
// when its whole list goes away, so does the mark.
import { isUsable } from "./layers";
import { watchPage } from "./watchPage";
import { allMarksIn, mark, onMark, unmark } from "./marks";

const saidOff = "aria-disabled";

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
  return left.slice(at).find(isUsable) ?? left.slice(0, at).findLast(isUsable);
};

// Returns how to stop.
export const keepMark = (): (() => void) => {
  let kept: Kept | null = null;
  const stop = onMark((now) => {
    kept = keep(now);
  });
  // Off, it loses the mark, also behind a window: it does not have it again by itself when it can be used.
  const dropOff = (): void =>
    document.querySelectorAll<HTMLElement>("[data-marked]:disabled").forEach((off) => unmark(off));
  // One that says why it is off can be reached (RF-GE-14): it loses the mark only when it goes off.
  const dropSaidOff = (changes: MutationRecord[]): void => {
    for (const { attributeName, target } of changes) {
      const element = target as HTMLElement;
      if (attributeName === saidOff && element.matches(`[data-marked][${saidOff}="true"]`)) unmark(element);
    }
  };
  const look = (changes: MutationRecord[]): void => {
    dropOff();
    dropSaidOff(changes);
    if (!kept || kept.element.isConnected) return;
    const heir = heirOf(kept);
    kept = null;
    if (heir) mark(heir);
  };
  const stopWatching = watchPage(look, ["disabled", saidOff]);
  return () => {
    stop();
    stopWatching();
  };
};

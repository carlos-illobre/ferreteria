// RF-TE-44: when a screen opens, the cursor goes to its main box ([data-main-box]), ready to write, once it is there; unless
// the person does something first, or is writing somewhere else.
import { enterBox, isBox } from "./boxes";
import { isUsable, openLayer } from "./layers";
import { watchPage } from "./watchPage";

const mainBox = (): HTMLElement | null => {
  // A window over it has the cursor.
  if (openLayer()) return null;
  return [...document.querySelectorAll<HTMLElement>("[data-main-box]")].find(isUsable) ?? null;
};

export interface MainBox {
  // A screen opens.
  enter: () => void;
  stop: () => void;
}

export const createMainBox = (isOn: () => boolean): MainBox => {
  // The one of the screen before may still be there for a moment: the cursor goes on to the new one.
  let last: HTMLElement | null = null;
  const isWriting = (cursor: Element | null): boolean => cursor !== last && isBox(cursor);
  const look = (): void => {
    const box = mainBox();
    if (!box || box === last || isWriting(document.activeElement)) return;
    last = box;
    enterBox(box);
  };
  let stop = (): void => undefined;
  const enter = (): void => {
    stop();
    if (!isOn()) return;
    last = null;
    const listening = new AbortController();
    const { signal } = listening;
    const stopWatching = watchPage(look);
    stop = () => {
      listening.abort();
      stopWatching();
    };
    for (const act of ["keydown", "mousedown"]) addEventListener(act, stop, { signal, capture: true });
    look();
  };
  return { enter, stop: () => stop() };
};

// RF-TE-18, RF-TE-19: the letters. In the menu, and in a menu that opens over the page, an option with data-key is chosen
// with its letter alone. In the page's menu only while the cursor is in no box: there a letter is written.
import { isUsable, openLayer } from "./layers";
import { mark, marked, onMark, openMarked, unmark } from "./marks";
import { scannerMs } from "./oneAction";
import { openSection } from "./openSection";
import { menuHome } from "./zones";

const boxes = "input, textarea, select, [contenteditable]:not([contenteditable=false])";

const boxWithCursor = (): HTMLElement | null =>
  document.activeElement?.matches(boxes) ? (document.activeElement as HTMLElement) : null;

const isInMenu = (now: HTMLElement | null): boolean =>
  now?.closest("[data-letters]") != null && !boxWithCursor();

// Where the letters are now: a menu over the page that has them, or the page's.
const lettersNow = (): Element | null => {
  const layer = openLayer();
  if (layer) return layer.querySelector("[data-key]") ? layer : null;
  return isInMenu(marked()) ? document.querySelector("[data-letters]") : null;
};

const optionOf = (letters: Element, key: string): HTMLElement | undefined =>
  [...letters.querySelectorAll<HTMLElement>("[data-key]")].find(
    (option) => isUsable(option) && option.dataset["key"]?.toLowerCase() === key.toLowerCase(),
  );

// A section of the page's menu, or an option of a menu over it.
export const choose = (option: HTMLElement): void => {
  if (option.closest("[data-letters]") && option.dataset["key"]) openSection(option);
  else openMarked(option);
};

// RF-TE-14: a letter chooses when no other key came right after it: a barcode reader's first one looks like a person's,
// and only the next one tells. It is the module's one timer, a single wait of 50 ms.
export interface Letters {
  // Whether the key was the letters': every character is while they are on, so none is written behind them.
  take: (event: KeyboardEvent, isGlued: boolean) => boolean;
  stop: () => void;
}

export const createLetters = (): Letters => {
  let waiting = 0;
  const stop = (): void => clearTimeout(waiting);
  const chooseNow = (key: string): void => {
    const letters = lettersNow();
    const option = letters && optionOf(letters, key);
    if (option) choose(option);
  };
  return {
    take: ({ key, repeat }, isGlued) => {
      stop();
      if (key.length !== 1 || !lettersNow()) return false;
      if (!repeat && !isGlued) waiting = window.setTimeout(() => chooseNow(key), scannerMs);
      return true;
    },
    stop,
  };
};

export interface MenuLetters {
  // To the section that is open, with the cursor out of its box.
  toMenu: () => void;
  // Back to where it was; false when toMenu did not bring it here.
  leaveMenu: () => boolean;
  stop: () => void;
}

export const watchMenu = (onMenu: (isIn: boolean) => void): MenuLetters => {
  let isIn = false;
  let before: { box: HTMLElement; row: HTMLElement | null } | null = null;
  const stop = onMark((now) => {
    if (isInMenu(now) === isIn) return;
    isIn = !isIn;
    if (!isIn) before = null;
    onMenu(isIn);
  });
  const goHome = (): void => {
    const home = menuHome();
    if (home && home !== marked()) mark(home);
  };
  return {
    toMenu: () => {
      if (openLayer() || !menuHome()) return;
      const box = boxWithCursor();
      before = box && { box, row: marked() };
      box?.blur();
      goHome();
      // Told that the mark is in the menu, the page may show more of it, the open section included; unless an arrow
      // has moved the mark meanwhile.
      const first = marked();
      requestAnimationFrame(() => isIn && marked() === first && goHome());
    },
    leaveMenu: () => {
      if (!isIn || !before) return false;
      const { box, row } = before;
      before = null;
      unmark();
      box.focus();
      if (row?.isConnected) mark(row);
      return true;
    },
    stop,
  };
};

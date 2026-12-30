// RF-TE-18, RF-TE-19: the letters. In the menu, and in a menu that opens over the page, an option with data-key is chosen
// with its letter alone. In the page's menu only while the cursor is in no box: there a letter is written.
import { ownArrows } from "./boxes";
import { isUsable, openLayer } from "./layers";
import { mark, markByItself, marked, onMark, openMarked, unmark } from "./marks";
import { isCharacter, scannerMs } from "./oneAction";
import { menuHome } from "./stops";

const boxes = `input, ${ownArrows}`;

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
export const choose = (option: HTMLElement, toMainBox: () => void): void => {
  // The mark leaves the menu, so the next key is the new screen's.
  if (option.closest("[data-letters]") && option.dataset["key"]) {
    option.click();
    unmark();
    // Also when it is the one already open.
    return toMainBox();
  }
  // The first profit of a row, chosen: the mark goes on from its row.
  const row = option.closest("[data-mark-start]")?.closest<HTMLElement>("[data-mark]");
  openMarked(option);
  if (row) markByItself(row);
};

// RF-TE-14: a letter chooses when no other character came right after it: a barcode reader's first one looks like a
// person's, and only the next one tells. It is the module's one timer, a single wait of 50 ms.
export interface Letters {
  // Before any key is handled: a letter that waits is a reader's if a character or Enter follows; with any other key it
  // is a person's, and it chooses now, so that key finds the page already changed.
  settle: (event: KeyboardEvent) => void;
  // Whether the key was the letters': every character is while they are on, so none is written behind them.
  take: (event: KeyboardEvent, isGlued: boolean) => boolean;
  stop: () => void;
}

export const createLetters = (toMainBox: () => void): Letters => {
  let timer = 0;
  let waiting = "";
  const stop = (): void => {
    clearTimeout(timer);
    waiting = "";
  };
  const chooseWaiting = (): void => {
    const letters = lettersNow();
    const option = letters && optionOf(letters, waiting);
    stop();
    if (option) choose(option, toMainBox);
  };
  return {
    settle: (event) => {
      // Shift comes before a capital, a reader's too.
      if (!waiting || event.key === "Shift") return;
      if (isCharacter(event) || event.key === "Enter") stop();
      else chooseWaiting();
    },
    take: ({ key, repeat }, isGlued) => {
      if (key.length !== 1 || !lettersNow()) return false;
      if (repeat || isGlued) return true;
      waiting = key;
      timer = window.setTimeout(chooseWaiting, scannerMs);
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

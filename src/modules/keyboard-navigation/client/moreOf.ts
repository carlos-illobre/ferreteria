// RF-TE-19: «more», the actions of the marked row that have no key of their own, or the page's with no row marked. They
// are the buttons the page already has, with data-more: the module lists them with their letters and the host draws them.
import { isUsable, openLayer } from "./layers";
import { marked } from "./marks";

export interface MoreItem {
  name: string;
  // Alone, without Alt, while the list is open.
  letter: string;
  // The one chosen now, in a group of options.
  isOn: boolean;
  isDanger: boolean;
  run: () => void;
}

export interface More {
  row: HTMLElement | null;
  // What to draw it beside: the row, or the first of the page's buttons.
  near: HTMLElement;
  items: MoreItem[];
}

const chosen = '[aria-checked="true"], [aria-pressed="true"], [aria-selected="true"]';

const nameOf = (button: HTMLElement): string =>
  button.dataset["more"] || (button.getAttribute("aria-label") ?? button.innerText).trim();

const plain = (text: string): string =>
  text
    .normalize("NFD")
    .replace(/[^a-z]/gi, "")
    .toUpperCase();

// The options of a group are numbered; anything else takes the first letter of its name still free, or any.
const createLetters = (): ((button: HTMLElement) => string) => {
  const free = new Set("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
  let number = 0;
  return (button) => {
    if (button.matches("[role=radio]")) return String((number += 1));
    const letter = [...plain(nameOf(button)), ...free].find((one) => free.has(one)) ?? "";
    free.delete(letter);
    return letter;
  };
};

const buttonsOf = (row: HTMLElement | null): HTMLElement[] =>
  [...(row ?? document).querySelectorAll<HTMLElement>("[data-more]")].filter(
    (button) => isUsable(button) && (row !== null || button.closest("[data-mark]") === null),
  );

// The marked row; the menu and the tabs are not rows.
const markedRow = (): HTMLElement | null => {
  const element = marked();
  return element?.closest("[data-letters], [data-tabs]") ? null : element;
};

// A box gets the cursor; a button, the click. Nothing if it is off or gone since the list opened.
const use = (element: HTMLElement): void => {
  if (!isUsable(element)) return;
  if (element.matches("input, textarea, select")) element.focus();
  else element.click();
};

// null: there is nothing more, or something is already open.
export const moreNow = (): More | null => {
  const row = markedRow();
  const buttons = openLayer() ? [] : buttonsOf(row);
  const [first] = buttons;
  if (!first) return null;
  const letterOf = createLetters();
  const items = buttons.map((button) => ({
    name: nameOf(button),
    letter: letterOf(button),
    isOn: button.matches(chosen),
    isDanger: button.dataset["danger"] !== undefined,
    run: () => use(button),
  }));
  return { row, near: row ?? first, items };
};

// RF-TE-19: «more», the actions of the marked row that have no key of their own, or the page's with no row marked. They
// are the buttons the page already has, with data-more: moreItems lists them with their letters and the host draws them.
import { isUsable, openLayer } from "./layers";
import { marked } from "./marks";

export interface More {
  row: HTMLElement | null;
  // What to draw it beside: the row, or the first of the page's buttons.
  near: HTMLElement;
  buttons: HTMLElement[];
}

const buttonsOf = (row: HTMLElement | null): HTMLElement[] =>
  [...(row ?? document).querySelectorAll<HTMLElement>("[data-more]")].filter(
    (button) => isUsable(button) && (row !== null || button.closest("[data-mark]") === null),
  );

// The marked row, or the one the marked button is in; the menu and what is in no row are not rows.
const markedRow = (): HTMLElement | null => {
  const element = marked();
  return element?.closest("[data-letters]") ? null : (element?.closest<HTMLElement>("[data-mark]") ?? null);
};

// null: there is nothing more, or something is already open.
export const moreNow = (): More | null => {
  const row = markedRow();
  const buttons = openLayer() ? [] : buttonsOf(row);
  const [first] = buttons;
  return first ? { row, near: row ?? first, buttons } : null;
};

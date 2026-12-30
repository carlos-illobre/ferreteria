// RF-TE-15: a screen reader hears what is marked, though the cursor does not move. A box that says which list it handles
// (aria-controls) points to the marked row, as a search box with its list does; anything else is said in a live region,
// because the standard only lets a box point to its own list.
import { isBox } from "./boxes";
import { onMark } from "./marks";
import { itemsAround } from "./stops";

// «Customers, 5 of 15», in the host's words.
export type Say = (name: string, at: number, count: number) => string;

const pointer = "aria-activedescendant";
const longest = 120;

// A box, by its label, or by what it shows when empty.
const textOf = (element: HTMLElement): string => {
  if (!isBox(element)) return element.innerText;
  const { labels, placeholder } = element as HTMLInputElement;
  return labels?.[0]?.innerText || placeholder;
};
const nameOf = (element: HTMLElement): string =>
  (element.getAttribute("aria-label") ?? textOf(element)).replace(/\s+/g, " ").trim().slice(0, longest);

// Not role=status, which is what the host's own notices are.
const newRegion = (): HTMLElement => {
  const region = document.createElement("div");
  region.setAttribute("aria-live", "polite");
  region.setAttribute("aria-atomic", "true");
  region.dataset["keyboardSaid"] = "";
  document.body.append(region);
  return region;
};

const isListOf = (box: Element, element: Element): boolean =>
  (box.getAttribute("aria-controls") ?? "")
    .split(" ")
    .some((id) => document.getElementById(id)?.contains(element));

let ids = 0;
const idOf = (element: Element): string => (element.id ||= `keyboard-mark-${(ids += 1)}`);

// A long table draws a few rows and says how many there are, its heading with them.
const countOf = (element: HTMLElement, drawn: number): number => {
  const said = element.closest("[aria-rowcount]")?.getAttribute("aria-rowcount") ?? 0;
  return Math.max(drawn, Number(said) - 1);
};

// Returns how to stop.
export const announceMarks = (say: Say): (() => void) => {
  const region = newRegion();
  const stop = onMark((element) => {
    document.querySelector(`[${pointer}]`)?.removeAttribute(pointer);
    region.textContent = "";
    if (!element) return;
    const box = document.activeElement as Element;
    if (isListOf(box, element)) return box.setAttribute(pointer, idOf(element));
    const items = itemsAround(element);
    region.textContent = say(nameOf(element), items.indexOf(element) + 1, countOf(element, items.length));
  });
  return () => {
    stop();
    region.remove();
  };
};

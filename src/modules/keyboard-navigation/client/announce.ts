// RF-TE-15: a screen reader hears what is marked, though the cursor does not move. A box that says which list it handles
// (aria-controls) points to the marked row, as a search box with its list does; anything else is said in a live region,
// because the standard only lets a box point to its own list.
import { marked } from "./marks";
import { itemsAround } from "./zones";

// «Customers, 5 of 15», in the host's words.
export type Say = (name: string, at: number, count: number) => string;

const pointer = "aria-activedescendant";
const longest = 120;

const nameOf = (element: HTMLElement): string =>
  (element.getAttribute("aria-label") ?? element.innerText).replace(/\s+/g, " ").trim().slice(0, longest);

// Not role=status, which is what the host's own notices are.
const newRegion = (): HTMLElement => {
  const region = document.createElement("div");
  region.setAttribute("aria-live", "polite");
  region.setAttribute("aria-atomic", "true");
  region.dataset["keyboardSaid"] = "";
  Object.assign(region.style, { position: "fixed", width: "1px", height: "1px", overflow: "hidden" });
  Object.assign(region.style, { clipPath: "inset(50%)", whiteSpace: "nowrap" });
  document.body.append(region);
  return region;
};

const isListOf = (box: Element, element: Element): boolean =>
  (box.getAttribute("aria-controls") ?? "")
    .split(" ")
    .some((id) => document.getElementById(id)?.contains(element));

let ids = 0;
const idOf = (element: Element): string => (element.id ||= `keyboard-mark-${(ids += 1)}`);

// Returns how to stop.
export const announceMarks = (say: Say): (() => void) => {
  const region = newRegion();
  const tell = (): void => {
    document.querySelector(`[${pointer}]`)?.removeAttribute(pointer);
    region.textContent = "";
    const element = marked();
    if (!element) return;
    const box = document.activeElement as Element;
    if (isListOf(box, element)) return box.setAttribute(pointer, idOf(element));
    const items = itemsAround(element);
    region.textContent = say(nameOf(element), items.indexOf(element) + 1, items.length);
  };
  document.addEventListener("keyboard:mark", tell);
  return () => {
    document.removeEventListener("keyboard:mark", tell);
    region.remove();
  };
};

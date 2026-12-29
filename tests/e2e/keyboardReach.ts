// RF-TE-02, RF-TE-38: what can be clicked on a screen, and what the keyboard reached of it.
import type { Page } from "@playwright/test";

interface Reach extends Window {
  clickable: Set<Element>;
  // By the cursor (Tab) and by the mark (the arrows).
  focused: Set<Element>;
  marked: Set<Element>;
}

// Before the page's own code: every element given a click is noted, whatever it is made of (one that only listens first,
// before what is inside, does nothing of its own), and so is everything the cursor or the mark gets to.
export const watchReach = async (page: Page): Promise<void> => {
  await page.addInitScript(() => {
    const own = window as unknown as Reach;
    own.clickable = new Set();
    own.focused = new Set();
    own.marked = new Set();
    const listen = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (this: EventTarget, type: string, ...rest) {
      if (type === "click" && this instanceof Element && rest[1] !== true) own.clickable.add(this);
      return listen.call(this, type, ...rest);
    };
    addEventListener("focusin", ({ target }) => own.focused.add(target as Element));
    document.addEventListener("keyboard:mark", (event) => {
      const { detail } = event as CustomEvent<Element | null>;
      if (detail) own.marked.add(detail);
    });
  });
};

// What can be clicked inside there and Tab never got to, by its name. What a drawing has inside is its own (RF-PN-18).
export const missedByTab = (page: Page, inside = "body"): Promise<string[]> =>
  page.evaluate((root) => {
    const { clickable, focused } = window as unknown as Reach;
    const controls =
      "button, a[href], input, select, textarea, summary, [role=button], [role=tab], [role=radio]";
    const isThere = (element: Element): boolean =>
      element.closest(root) !== null &&
      element.checkVisibility() &&
      !element.matches(":disabled") &&
      // The arrow over what has more below is only for the pointer: the keyboard scrolls by itself (lineamientos «Scroll»).
      !element.closest("[inert], [data-own-keys], [data-more-below]");
    const isAny = (some: Iterable<Element>): boolean => [...some].some((one) => focused.has(one));
    // A row is opened by its name; a label, by its box.
    const isInside = (element: Element): boolean =>
      isAny(element.querySelectorAll(element.matches("label") ? "input" : "[data-mark-main]"));
    // What a search box suggests: its own arrows go over it.
    const isSuggested = (element: Element): boolean =>
      element.closest("[role=listbox]") !== null && isAny(document.querySelectorAll("[role=combobox]"));
    // One of a group with a single stop: its arrows go to the others.
    const isInGroup = (element: Element): boolean =>
      element.getAttribute("tabindex") === "-1" &&
      isAny(element.closest("[role=radiogroup], [role=tablist]")?.querySelectorAll("*") ?? []);
    return [...new Set([...clickable, ...document.querySelectorAll(controls)])]
      .filter((one) => isThere(one) && !focused.has(one) && !isInside(one))
      .filter((one) => !isInGroup(one) && !isSuggested(one))
      .map((one) => `<${one.tagName.toLowerCase()}> ${one.getAttribute("aria-label") ?? one.textContent}`)
      .map((name) => name.slice(0, 90));
  }, inside);

// What the arrows should mark, and never did.
export const missedByArrows = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const { marked } = window as unknown as Reach;
    return [
      ...document.querySelectorAll(
        "[data-mark]:not(:disabled), [data-tabs] :is([role=tab], [role=radio]):not(:disabled)",
      ),
    ]
      .filter((one) => one.checkVisibility() && !one.closest("[inert]") && !marked.has(one))
      .map((one) => (one.getAttribute("aria-label") ?? one.textContent).slice(0, 90));
  });

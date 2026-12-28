// RF-TE-18, CU-24: a section opened from the menu with the keyboard. The mark leaves the menu, so the next arrow is the new
// screen's; and the cursor goes to its search box, once it is on the page, unless the person did something else first.
import { isUsable } from "./layers";
import { unmark } from "./marks";

const searchBox = (): HTMLElement | undefined =>
  [...document.querySelectorAll<HTMLElement>('input[type="search"], [role="combobox"]')].find(isUsable);

export const openSection = (section: HTMLElement): void => {
  const before = searchBox();
  const waiting = new AbortController();
  const observer = new MutationObserver(() => {
    const box = searchBox();
    if (!box || box === before) return;
    waiting.abort();
    box.focus();
  });
  section.click();
  unmark();
  waiting.signal.addEventListener("abort", () => observer.disconnect());
  observer.observe(document.body, { childList: true, subtree: true });
  for (const done of ["keydown", "mousedown"])
    addEventListener(done, () => waiting.abort(), { signal: waiting.signal, capture: true });
};

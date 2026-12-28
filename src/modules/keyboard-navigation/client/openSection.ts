// RF-TE-18, CU-24: a section opened from the menu with the keyboard. The mark leaves the menu, so the next arrow is the new
// screen's; and the cursor goes to its search box, once it is on the page, unless the person did something else first.
import { isUsable } from "./layers";
import { unmark } from "./marks";
import { watchPage } from "./watchPage";

const searchBox = (): HTMLElement | undefined =>
  [...document.querySelectorAll<HTMLElement>('input[type="search"], [role="combobox"]')].find(isUsable);

export const openSection = (section: HTMLElement): void => {
  const before = searchBox();
  section.click();
  unmark();
  const stopWatching = watchPage(() => {
    const box = searchBox();
    if (!box || box === before) return;
    stop();
    box.focus();
  });
  const stop = (): void => {
    stopWatching();
    for (const done of ["keydown", "mousedown"]) removeEventListener(done, stop, true);
  };
  for (const done of ["keydown", "mousedown"]) addEventListener(done, stop, true);
};

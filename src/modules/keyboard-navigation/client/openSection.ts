// RF-TE-18, CU-24: a section opened from the menu with the keyboard. The mark leaves the menu, so the next arrow is the new
// screen's; and the cursor goes to its search box, once it is there.
import { isUsable } from "./layers";
import { unmark } from "./marks";
import { onceThere } from "./onceThere";

const searchBoxes = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('input[type="search"], [role="combobox"]'),
];

export const openSection = (section: HTMLElement): void => {
  const before = searchBoxes();
  section.click();
  unmark();
  onceThere(
    () => searchBoxes().find((box) => !before.includes(box) && isUsable(box)),
    (box) => box.focus(),
  );
};

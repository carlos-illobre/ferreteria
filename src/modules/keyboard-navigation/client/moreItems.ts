// RF-TE-19: the actions of «more», each with its name and its letter, for whoever draws the list: it is loaded with it.
import { isUsable } from "./layers";
import { isChosen } from "./marks";

export interface MoreItem {
  name: string;
  // Alone, without Alt, while the list is open.
  letter: string;
  // The one chosen now, in a group of options.
  isOn: boolean;
  isDanger: boolean;
  run: () => void;
}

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

// A box gets the cursor; a button, the click. Nothing if it is off or gone since the list opened.
const use = (element: HTMLElement): void => {
  if (!isUsable(element)) return;
  if (element.matches("input, textarea, select")) element.focus();
  else element.click();
};

export const moreItems = (buttons: HTMLElement[]): MoreItem[] => {
  const letterOf = createLetters();
  return buttons.map((button) => ({
    name: nameOf(button),
    letter: letterOf(button),
    isOn: isChosen(button),
    isDanger: button.dataset["danger"] !== undefined,
    run: () => use(button),
  }));
};

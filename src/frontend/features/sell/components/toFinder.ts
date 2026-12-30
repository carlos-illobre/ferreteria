// RF-TE-43: the cursor in Vender's search box, for the next customer.
const selector = '[data-shortcut="sell.find"]';

export const toFinder = (): void => document.querySelector<HTMLElement>(selector)?.focus();

// null: they are writing somewhere else, or nowhere.
export const finderWithCursor = (): HTMLInputElement | null =>
  document.querySelector<HTMLInputElement>(`${selector}:focus`);

// RF-VE-15: what was typed while a window was over it goes on where it was, with the cursor.
export const writeInFinder = (finder: HTMLInputElement, text: string): void => {
  finder.focus();
  if (!text) return;
  finder.value += text;
  finder.dispatchEvent(new Event("input", { bubbles: true }));
};

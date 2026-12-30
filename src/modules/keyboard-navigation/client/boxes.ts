// RF-TE-03, RF-TE-07: when an arrow belongs to the text or to the field that has the cursor, and not to the mark.
const textTypes = /^(text|search|email|tel|url|password)$/;
// The other inputs change their value with the arrows (a number, a date, a radio), but these do not.
const stillTypes = /^(checkbox|button|submit|reset|file|image)$/;
export const ownArrows = "textarea, select, [contenteditable]:not([contenteditable=false])";

// RF-TE-16: what uses the keys itself, a drawing for example, keeps them all ([data-own-keys]).
export const hasOwnKeys = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest("[data-own-keys]") !== null;

// A box of one line where text is written.
export const isLineBox = (target: Element): target is HTMLInputElement =>
  target instanceof HTMLInputElement && textTypes.test(target.type);

// ← and → leave a box only from the ends of its text. A box that does not tell where the cursor is (an email) keeps
// them while it has text.
const isTextsSideways = (box: HTMLInputElement, key: string): boolean => {
  if (box.value === "") return false;
  if (box.selectionStart === null || box.selectionEnd === null) return true;
  return key === "ArrowLeft" ? box.selectionEnd > 0 : box.selectionStart < box.value.length;
};

export const isKeyOfField = (target: EventTarget | null, key: string): boolean => {
  if (!(target instanceof Element)) return false;
  if (isLineBox(target)) return /Left|Right/.test(key) && isTextsSideways(target, key);
  if (target instanceof HTMLInputElement) return !stillTypes.test(target.type);
  return target.matches(ownArrows);
};

// The cursor in it, with what it has selected, as the browser does with Tab: what is written takes its place.
export const enterBox = (box: HTMLElement): void => {
  box.focus();
  if (box instanceof HTMLInputElement) box.select();
};

// RF-TE-03, RF-TE-07: the boxes where something is written. The arrows go over them as over anything else; with the cursor
// in one, they are its text's.
// These are pressed, or chosen, and nothing is written in them.
const pressTypes = /^(checkbox|radio|color|button|submit|reset|file|image)$/;
const textTypes = /^(text|search|email|tel|url|password)$/;
// These use the four arrows themselves.
export const ownArrows = "textarea, select, [contenteditable]:not([contenteditable=false])";
// What it finds is under it.
export const search = "[type=search], [role=combobox]";
// In one line ↑ and ↓ do nothing for the text: from what searches they go to what it found, and from a quantity, whose ←
// and → are its own, to what is around it. With nothing written in a search box, neither do ← and →. So a whole sale needs
// no other key (RF-TE-39).
const letsOut = `${search}, [data-steps] *`;

// RF-TE-16: what uses the keys itself, a drawing for example, keeps them all ([data-own-keys]).
export const hasOwnKeys = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest("[data-own-keys]") !== null;

export const isBox = (target: EventTarget | null): boolean => {
  if (target instanceof HTMLInputElement) return !pressTypes.test(target.type);
  return target instanceof Element && target.matches(ownArrows);
};

const isOfLine = (box: HTMLInputElement, key: string): boolean => {
  if (!textTypes.test(box.type) || !box.matches(letsOut)) return true;
  const isEmptySearch = box.value === "" && box.matches(search);
  return !isEmptySearch && /Left|Right/.test(key);
};

export const isKeyOfField = (target: EventTarget | null, key: string): boolean => {
  if (!(target instanceof HTMLInputElement)) return isBox(target);
  // A radio changes its choice with them.
  return isBox(target) ? isOfLine(target, key) : target.type === "radio";
};

// The cursor in it, with what it has selected, as the browser does with Tab: what is written takes its place. A text of
// several lines is not selected, as with Tab too.
export const enterBox = (box: HTMLElement): void => {
  box.focus();
  if (box instanceof HTMLInputElement) box.select();
};

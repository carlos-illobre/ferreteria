// RF-GE-14: the cursor in the box a problem is of; of a group of answers, in its first one.
const canHold = "input, textarea, button";

export const focusBox = (id: string): void => {
  const box = document.getElementById(id);
  const target = box?.matches(canHold) ? box : box?.querySelector<HTMLElement>(canHold);
  target?.focus();
};

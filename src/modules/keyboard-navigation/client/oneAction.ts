// RF-TE-13, RF-TE-14: an action is done once. A key held down repeats its keydown, and a barcode reader that types ends
// with an Enter glued to the last character: neither presses anything.
const scannerMs = 50;
const writesLines = "textarea, [contenteditable]:not([contenteditable=false])";
const writes = `${writesLines}, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset])`;

const isIn = (event: KeyboardEvent, selector: string): boolean =>
  event.target instanceof Element && event.target.matches(selector);

// Held in a text of several lines, Enter writes them; the space, in any box.
const isHeld = (event: KeyboardEvent): boolean =>
  event.repeat &&
  ((event.key === "Enter" && !isIn(event, writesLines)) || (event.key === " " && !isIn(event, writes)));

// A shortcut writes nothing: the Enter after it is a person's.
const isCharacter = ({ key, altKey, ctrlKey, metaKey }: KeyboardEvent): boolean =>
  key.length === 1 && !(altKey || ctrlKey || metaKey);

// Tells, key by key, whether it is one too many.
export const createOneAction = (): ((event: KeyboardEvent) => boolean) => {
  let lastCharacterAt = -Infinity;
  const isGlued = (event: KeyboardEvent): boolean =>
    event.key === "Enter" && event.timeStamp - lastCharacterAt < scannerMs && !isIn(event, writes);
  return (event) => {
    const isExtra = isHeld(event) || isGlued(event);
    if (isCharacter(event)) lastCharacterAt = event.timeStamp;
    return isExtra;
  };
};

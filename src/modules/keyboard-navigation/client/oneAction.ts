// RF-TE-13, RF-TE-14: an action is done once. A key held down repeats its keydown, and a barcode reader that types glues
// its characters, its spaces and its last Enter: none of them presses anything.
export const scannerMs = 50;
const writesLines = "textarea, [contenteditable]:not([contenteditable=false])";
const writes = `${writesLines}, input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset])`;

const isIn = (event: KeyboardEvent, selector: string): boolean =>
  event.target instanceof Element && event.target.matches(selector);

const presses = ({ key }: KeyboardEvent): boolean => key === "Enter" || key === " ";

// Held in a text of several lines, Enter writes them; the space, in any box.
const isHeld = (event: KeyboardEvent): boolean =>
  event.repeat && presses(event) && !isIn(event, event.key === " " ? writes : writesLines);

// In a box it writes, or confirms, as always.
const pressesOutside = (event: KeyboardEvent): boolean => presses(event) && !isIn(event, writes);

// The button with the cursor is saving: it is off (RF-TE-13).
const isOnBusy = (event: KeyboardEvent): boolean => presses(event) && isIn(event, '[aria-busy="true"]');

// A shortcut writes nothing: the Enter after it is a person's.
export const isCharacter = ({ key, altKey, ctrlKey, metaKey }: KeyboardEvent): boolean =>
  key.length === 1 && !(altKey || ctrlKey || metaKey);

export interface OneAction {
  // Key by key: right after a character, as only a reader types.
  isGlued: (event: KeyboardEvent) => boolean;
  // It presses nothing: held, a reader's outside a box, or on a button that is off.
  isExtra: (event: KeyboardEvent, isGlued: boolean) => boolean;
  // A button is pressed when the space comes up: the one that pressed nothing does not either.
  isExtraUp: (event: KeyboardEvent) => boolean;
}

export const createOneAction = (): OneAction => {
  let lastCharacterAt = -Infinity;
  let isSpaceOff = false;
  return {
    isGlued: (event) => {
      const isGlued = event.timeStamp - lastCharacterAt < scannerMs;
      if (isCharacter(event)) lastCharacterAt = event.timeStamp;
      return isGlued;
    },
    isExtra: (event, isGlued) => {
      if (isHeld(event)) return true;
      const isOff = isOnBusy(event) || (isGlued && pressesOutside(event));
      if (event.key === " ") isSpaceOff = isOff;
      return isOff;
    },
    isExtraUp: ({ key }) => key === " " && isSpaceOff,
  };
};

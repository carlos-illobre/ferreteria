// RF-TE-20: a combination written one way everywhere («Alt+R», «Ctrl+Shift+F», «/»), so the table, what a person
// chose and the key pressed compare as text. Letters and digits come from the physical key: they work with any
// keyboard layout, and with Alt, which in some changes the letter.
export const modifiers = ["Ctrl", "Alt", "Shift", "Meta"] as const;

// What it reads of a KeyboardEvent (shared/ has no DOM).
export interface KeyPress {
  key: string;
  code: string;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  metaKey: boolean;
}

// Alt and digits of the number pad write a character in Windows (Alt + 64 is @): they keep their own name.
const keyOf = ({ key, code }: KeyPress): string =>
  /^(?:Key|Digit)(.)$/.exec(code)?.[1] ?? (/^Numpad\d$/.test(code) ? code : key);

const upperIfLetter = (key: string): string => (key.length === 1 ? key.toUpperCase() : key);

export const comboOf = (press: KeyPress): string => {
  const isHeld = { Ctrl: press.ctrlKey, Alt: press.altKey, Shift: press.shiftKey, Meta: press.metaKey };
  return [...modifiers.filter((name) => isHeld[name]), upperIfLetter(keyOf(press))].join("+");
};

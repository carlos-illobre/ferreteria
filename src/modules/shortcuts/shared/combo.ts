// RF-TE-20: a combination written one way everywhere («Alt+R», «Ctrl+Shift+F», «/»), so the table, what a person
// chose and the key pressed compare as text. Letters and digits come from the physical key: they work with any
// keyboard layout, and with Alt, which in some changes the letter.
const modifiers = ["Ctrl", "Alt", "Shift", "Meta"] as const;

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

// As a person reads it: «Alt + K».
export const comboText = (combo: string): string => combo.replace("+", " + ");

// Keys of two words, which a first capital letter does not fix.
const twoWordKeys = ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "PageUp", "PageDown"];

const canonicalKey = (key: string): string =>
  twoWordKeys.find((name) => name.toLowerCase() === key.toLowerCase()) ??
  key.charAt(0).toUpperCase() + key.slice(1).toLowerCase();

// The same combination written in any way («shift+alt+o»), as comboOf writes it.
export const normalizeCombo = (combo: string): string => {
  // «Alt++»: the last + is the key.
  const isPlus = combo.endsWith("+");
  const parts = (isPlus ? combo.slice(0, -1) : combo).split("+").filter(Boolean);
  const key = isPlus ? "+" : canonicalKey(parts.pop() ?? "");
  const held = parts.map((part) => part.toLowerCase());
  return [...modifiers.filter((name) => held.includes(name.toLowerCase())), key].join("+");
};

// The keypad's key «⌫» erases the last character.
export const ERASE = "⌫";

const MAX = 6;

// A comma only for what is sold by fractions, once; «,» alone is «0,».
const typeComma = (typed: string, hasDecimals: boolean): string =>
  hasDecimals && !typed.includes(",") ? `${typed || "0"},` : typed;

// What is typed after a key of the keypad (or of the keyboard): up to six characters
// (docs/ux/maqueta count.html).
export const typeKey = (typed: string, key: string, hasDecimals: boolean): string => {
  if (key === ERASE) return typed.slice(0, -1);
  if (key === ",") return typeComma(typed, hasDecimals);
  return typed.length < MAX ? typed + key : typed;
};

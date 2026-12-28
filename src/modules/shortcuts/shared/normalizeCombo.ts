// RF-TE-20: apart from combo.ts: what only reads keys does not load it.
import { modifiers } from "./combo";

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

// RF-TE-20, RF-TE-26: a shortcut is Alt and a letter, a digit or the dot. The one list of what cannot be chosen and why,
// for the server that checks a choice and the screen that captures the key.
import { canBeChosen } from "./canBeChosen";
import { normalizeCombo } from "./normalizeCombo";

// "browser": the browser or the system takes it. "navigation": it moves around. "shape": it is not Alt and a letter.
export type WhyNot = "browser" | "navigation" | "shape";

const navigation = /^(Shift\+)?(Arrow(Up|Down|Left|Right)|Enter|Escape|Tab)$/;
// Alt + D, E and F: the address bar and the menu. Ctrl and Meta are always the browser's or the system's; with Ctrl,
// Alt is AltGr, which writes.
const browser = /^(Alt\+([DEF]|F4|Home|ArrowLeft|ArrowRight)|F5|F11|F12|Ctrl\+(?!Alt\+).+|.*Meta\+.+)$/;

export const whyNotAllowed = (combo: string): WhyNot | null => {
  const keys = normalizeCombo(combo);
  if (canBeChosen(keys)) return null;
  if (browser.test(keys)) return "browser";
  return navigation.test(keys) ? "navigation" : "shape";
};

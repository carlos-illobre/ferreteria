// RF-TE-18, RF-TE-19 (ADR-0058 §4): what joins the reusable arrows (keyboard-navigation) with Ferrebress: its words, the
// letters over the menu and «Otras cosas»; and the shortcuts, with their letters (joinShortcuts).
import { type NavigationSetup, startNavigation } from "@modules/keyboard-navigation/client/startNavigation";
import { followShortcuts } from "./followShortcuts";
import { joinShortcuts } from "./joinShortcuts";
import type { ShownLetter } from "./ShortcutLetters";
import "./keyboard.css";

// The menu shows its letters, with «Más» unfolded, while they work.
const showLetters = (isIn: boolean): void => {
  document.documentElement.toggleAttribute("data-menu-letters", isIn);
  if (isIn) document.querySelector<HTMLElement>("[data-letters] [aria-expanded=false]")?.click();
};

export interface KeyboardDrawing {
  drawMore: NavigationSetup["drawMore"];
  // []: Alt is up.
  drawLetters: (letters: ShownLetter[]) => void;
}

export interface Keyboard {
  // RF-TE-44: a screen opens.
  toMainBox: () => void;
  stop: () => void;
}

// Only the computer's view starts it.
export const startKeyboard = ({ drawMore, drawLetters }: KeyboardDrawing): Keyboard => {
  const navigation = startNavigation({
    isOn: () => true,
    // A button alone has no place among others.
    say: (name, at, count) => (count ? `${name}, ${at} de ${count}` : name),
    onMenu: showLetters,
    drawMore,
    mainButton: '[data-shortcut="window.main"], [data-shortcut$=".save"]',
  });
  const unfollow = followShortcuts();
  const leave = joinShortcuts(navigation, drawLetters);
  return {
    toMainBox: navigation.toMainBox,
    stop: () => {
      leave();
      unfollow();
      navigation.stop();
      showLetters(false);
    },
  };
};

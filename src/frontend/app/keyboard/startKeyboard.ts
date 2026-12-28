// RF-TE-18, RF-TE-19 (ADR-0058 §4): what joins the reusable arrows (keyboard-navigation) with Ferrebress: its words, the
// letters over the menu, «Otras cosas» and, until the shortcuts module is joined here (card Z4), Alt + 0 and Alt + «.».
import {
  type Navigation,
  type NavigationSetup,
  startNavigation,
} from "@modules/keyboard-navigation/client/startNavigation";
import "./keyboard.css";

// The menu shows its letters, with «Más» unfolded, while they work.
const showLetters = (isIn: boolean): void => {
  document.documentElement.toggleAttribute("data-menu-letters", isIn);
  if (isIn) document.querySelector<HTMLElement>("[data-letters] [aria-expanded=false]")?.click();
};

// Alt alone: AltGr comes as Ctrl + Alt. By the place of the key, so the number pad stays the browser's (RF-TE-20).
const isAlt = ({ altKey, ctrlKey, metaKey, shiftKey }: KeyboardEvent): boolean =>
  altKey && !(ctrlKey || metaKey || shiftKey);

const listenToAlt = ({ toMenu, openMore }: Navigation, signal: AbortSignal): void => {
  const actions = new Map([
    ["Digit0", toMenu],
    ["Period", openMore],
  ]);
  const onKey = (event: KeyboardEvent): void => {
    const action = isAlt(event) ? actions.get(event.code) : undefined;
    if (!action) return;
    event.preventDefault();
    if (!event.repeat) action();
  };
  addEventListener("keydown", onKey, { signal });
};

// Only the computer's view starts it. Returns how to stop.
export const startKeyboard = (drawMore: NavigationSetup["drawMore"]): (() => void) => {
  const navigation = startNavigation({
    isOn: () => true,
    say: (name, at, count) => `${name}, ${at} de ${count}`,
    onMenu: showLetters,
    drawMore,
  });
  const listening = new AbortController();
  listenToAlt(navigation, listening.signal);
  return () => {
    listening.abort();
    navigation.stop();
    showLetters(false);
  };
};

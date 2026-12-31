// ADR-0058 §4: the keyboard of the computer's view, on while this is on the page, and the list «Otras cosas» when it is
// asked for (RF-TE-19) and the letters of the shortcuts while Alt is held (RF-TE-22).
import type { JSX } from "preact";
import { useLocation } from "preact-iso";
import { useEffect, useRef, useState } from "preact/hooks";
import type { More } from "@modules/keyboard-navigation/client/moreOf";
import { LazyDrawings } from "./LazyDrawings";
import type { ShownLetter } from "./ShortcutLetters";
import { type Keyboard, startKeyboard } from "./startKeyboard";

export const KeyboardLayer = (): JSX.Element => {
  const [more, setMore] = useState<More | null>(null);
  const [letters, setLetters] = useState<ShownLetter[]>([]);
  const keyboard = useRef<Keyboard | null>(null);
  useEffect(() => {
    const { stop } = (keyboard.current = startKeyboard({ drawMore: setMore, drawLetters: setLetters }));
    return stop;
  }, []);
  // What it lists is of the screen it was opened on.
  const { path } = useLocation();
  useEffect(() => {
    setMore(null);
    keyboard.current?.toMainBox();
  }, [path]);
  return <LazyDrawings more={more} letters={letters} onClose={() => setMore(null)} />;
};

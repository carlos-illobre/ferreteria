// RF-TE-22 (ADR-0058 §4): the letters over their buttons, while Alt is held. They follow what scrolls.
import { createPortal, type JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { ShownKey } from "@modules/shortcuts/client/activeShortcuts";
import { type Box, letterSpot, type LetterPlace } from "./letterSpot";

export interface ShownLetter extends ShownKey {
  // «Otras cosas», of the marked row.
  isOfRow?: boolean;
}

const page = (): Box => ({ left: 0, top: 0, right: innerWidth, bottom: innerHeight });

const clipsOf = (element: Element | null): Box[] => {
  if (!element) return [page()];
  const isClip = getComputedStyle(element).overflowY !== "visible";
  return [...(isClip ? [element.getBoundingClientRect()] : []), ...clipsOf(element.parentElement)];
};

const placeOf = ({ button, isOfRow }: ShownLetter): LetterPlace => {
  if (isOfRow) return "row";
  return (button as HTMLElement).dataset["letter"] === "beside" ? "beside" : "corner";
};

const Letter = ({ letter }: { letter: ShownLetter }): JSX.Element | null => {
  // A box is seen with its frame (a search with its icon); a button in it, the microphone, by itself.
  const { button } = letter;
  const seen = (button.matches("button") ? null : button.closest("[data-field]")) ?? button;
  const spot = letterSpot(seen.getBoundingClientRect(), clipsOf(seen.parentElement), placeOf(letter));
  return (
    spot && (
      <kbd data-shortcut-letter style={{ left: `${spot.left}px`, top: `${spot.top}px` }}>
        {letter.keys.replace("Alt+", "")}
      </kbd>
    )
  );
};

export const ShortcutLetters = ({ letters }: { letters: ShownLetter[] }): JSX.Element => {
  const [, redraw] = useState(0);
  useEffect(() => {
    const move = (): void => redraw((times) => times + 1);
    document.addEventListener("scroll", move, { capture: true, passive: true });
    addEventListener("resize", move);
    return () => {
      document.removeEventListener("scroll", move, { capture: true });
      removeEventListener("resize", move);
    };
  }, []);
  return createPortal(
    <div aria-hidden="true">
      {letters.map((letter) => (
        <Letter key={letter.keys} letter={letter} />
      ))}
    </div>,
    document.body,
  );
};

// ADR-0058 §4: what Ferrebress draws for its keyboard: the list «Otras cosas» (RF-TE-19) and the letters over the buttons
// while Alt is held (RF-TE-22).
import type { JSX } from "preact";
import type { More } from "@modules/keyboard-navigation/client/moreOf";
import { MoreMenu } from "./MoreMenu";
import { ShortcutLetters, type ShownLetter } from "./ShortcutLetters";

export interface KeyboardDrawingsProps {
  more: More | null;
  letters: ShownLetter[];
  onClose: () => void;
}

export const KeyboardDrawings = ({ more, letters, onClose }: KeyboardDrawingsProps): JSX.Element => (
  <>
    {more && <MoreMenu more={more} onClose={onClose} />}
    {letters.length > 0 && <ShortcutLetters letters={letters} />}
  </>
);

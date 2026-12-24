// What a Board takes: its columns and cards, and the answer to a move.
import type { ComponentChildren } from "preact";
import type { IconName } from "../Icon/Icon";

// One column of a Board: a state the cards go through.
export interface BoardColumn<C extends string = string> {
  id: C;
  title: string;
  // On the phone's pill, when the title is long.
  shortTitle?: string | undefined;
  icon: IconName;
  tone?: "brand" | "action" | "urgent" | "success" | "error" | "muted" | undefined;
  // Under the title on the desktop (e.g. the column's total).
  subtitle?: ComponentChildren;
  // Alone above the cards on the phone, where the pill already says the title and the count.
  phoneSubtitle?: ComponentChildren;
  // The «?» beside the title (desktop only).
  help?: ComponentChildren;
  // Can be folded to a narrow strip (desktop); isFolded starts it folded.
  isFoldable?: boolean | undefined;
  isFolded?: boolean | undefined;
  // Its row in the «Pasar a…» menu is red.
  isDanger?: boolean | undefined;
  // Shown when the column has no cards.
  empty?: ComponentChildren;
}

// What the screen answers to a move: false sends the card back; true keeps it where the new items
// put it; { into } merges it into another card (it flies into it); { as } says the card got a new id.
export type BoardMoveResult = boolean | { into: string } | { as: string };

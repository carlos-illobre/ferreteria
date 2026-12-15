import type { ComponentChildren, JSX } from "preact";
import { useViewport } from "../useViewport/useViewport";
import { BoardDesktop } from "./BoardDesktop";
import { BoardPhone } from "./BoardPhone";
import type { BoardColumn } from "./boardTypes";
import type { BoardMoveHandler } from "./useBoardMoves";

export interface BoardProps<C extends string, T> {
  columns: BoardColumn<C>[];
  // In the order they are shown inside each column.
  items: T[];
  idOf: (item: T) => string;
  columnOf: (item: T) => C;
  // The columns a card may go to; none hides its «Pasar a» and it cannot be dragged anywhere.
  targetsOf: (item: T) => C[];
  renderCard: (item: T) => ComponentChildren;
  // More in the card's foot, before its «Pasar a».
  renderFoot?: ((item: T) => ComponentChildren) | undefined;
  cardClass?: ((item: T) => string) | undefined;
  // The quieter line of a column in the «Pasar a…» menu, and the tip of a single «Pasar a X».
  moveSub?: ((item: T, to: C) => string) | undefined;
  moveTip?: ((item: T, to: C) => string) | undefined;
  // The screen applies the move (new items) or refuses it (false: the card goes back). It may ask
  // first (a dialog anchored to `anchor`) and answer with a promise.
  onMove: BoardMoveHandler<C>;
  onOpen?: ((id: string, card: HTMLElement) => void) | undefined;
  // Phone: the column shown; changing it slides there. onColumnChange tells when the user changes it.
  column?: C | undefined;
  onColumnChange?: ((id: C) => void) | undefined;
  label?: string | undefined;
  moveLabel?: string | undefined;
  class?: string | undefined;
}

// A kanban board (docs/ux/maqueta/fb.js FB.board): one column per state, cards drawn by the screen.
// Desktop: all the columns, drag and drop; phone: one column at a time, a pill and a sideways swipe.
export const Board = <C extends string, T>(props: BoardProps<C, T>): JSX.Element =>
  useViewport().isPhone.value ? <BoardPhone {...props} /> : <BoardDesktop {...props} />;

// One column of the board: its head and its cards.
import type { ComponentChildren, JSX } from "preact";
import type { BoardColumn } from "./boardTypes";
import { MoreBelow } from "../MoreBelow/MoreBelow";
import styles from "./Board.module.css";

export interface BoardLaneProps {
  column: BoardColumn;
  index: number;
  // On screen: always on the desktop, the current column on the phone.
  isShown: boolean;
  isFolded?: boolean;
  // While dragging: takes the card, does not, or is under it.
  mark?: "ok" | "no" | "over" | "" | undefined;
  head: ComponentChildren;
  children: ComponentChildren;
}

export const BoardLane = (props: BoardLaneProps): JSX.Element => {
  const { column } = props;
  const look = [
    styles.col,
    styles[column.tone ?? ""],
    props.isFolded ? styles.isFolded : "",
    styles[props.mark ?? ""],
  ];
  return (
    <section
      class={look.filter(Boolean).join(" ")}
      data-col={column.id}
      data-shown={props.isShown || undefined}
      style={{ "--i": props.index }}
      aria-label={column.title}
    >
      {props.head}
      <div class={styles.list} data-list={column.id}>
        {props.children}
      </div>
      <MoreBelow />
    </section>
  );
};

// The cards of one column, or what the column says when it has none.
import type { JSX } from "preact";
import type { BoardProps } from "./Board";
import { BoardCard } from "./BoardCard";
import { BoardMoveButton } from "./BoardMoveButton";
import type { BoardColumn } from "./boardTypes";
import styles from "./Board.module.css";

export interface BoardCardsProps<C extends string, T> {
  board: BoardProps<C, T>;
  column: BoardColumn<C>;
  isTap?: boolean;
  onPick: (id: string, to: C, anchor: HTMLElement) => void;
}

const targetsOf = <C extends string, T>(board: BoardProps<C, T>, item: T): BoardColumn[] =>
  board.targetsOf(item).flatMap((to) => board.columns.filter((c) => c.id === to));

const Foot = <C extends string, T>({
  board,
  item,
  onPick,
}: {
  board: BoardProps<C, T>;
  item: T;
  onPick: BoardCardsProps<C, T>["onPick"];
}): JSX.Element => (
  <>
    {board.renderFoot?.(item)}
    <BoardMoveButton
      targets={targetsOf(board, item)}
      label={board.moveLabel ?? "Pasar a"}
      subOf={board.moveSub && ((to) => board.moveSub?.(item, to as C) ?? "")}
      tipOf={board.moveTip && ((to) => board.moveTip?.(item, to as C) ?? "")}
      onPick={(to, anchor) => onPick(board.idOf(item), to as C, anchor)}
    />
  </>
);

const hasFoot = <C extends string, T>(board: BoardProps<C, T>, item: T): boolean =>
  board.renderFoot !== undefined || board.targetsOf(item).length > 0;

export const BoardCards = <C extends string, T>(props: BoardCardsProps<C, T>): JSX.Element => {
  const { board, column } = props;
  const items = board.items.filter((item) => board.columnOf(item) === column.id);
  if (!items.length)
    return (
      <div class={styles.empty} data-empty>
        {column.empty}
      </div>
    );
  return (
    <>
      {items.map((item, index) => (
        <BoardCard
          key={board.idOf(item)}
          id={board.idOf(item)}
          index={index}
          class={board.cardClass?.(item)}
          isTap={props.isTap ?? false}
          onOpen={board.onOpen}
          foot={hasFoot(board, item) && <Foot board={board} item={item} onPick={props.onPick} />}
        >
          {board.renderCard(item)}
        </BoardCard>
      ))}
    </>
  );
};

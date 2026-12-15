import type { JSX, RefObject } from "preact";
import { useRef, useState } from "preact/hooks";
import type { BoardProps } from "./Board";
import { BoardCards } from "./BoardCards";
import { BoardLane } from "./BoardLane";
import { BoardLaneHead } from "./BoardLaneHead";
import type { BoardColumn } from "./boardTypes";
import type { DragState } from "./dragSession";
import { useBoardDrag } from "./useBoardDrag";
import { useBoardMoves, type BoardMover } from "./useBoardMoves";
import { useEntering } from "./useEntering";
import styles from "./Board.module.css";

const markOf = (drag: DragState | null, col: string): "ok" | "no" | "over" | "" => {
  if (!drag || col === drag.src) return "";
  if (drag.over === col) return "over";
  return drag.targets.includes(col) ? "ok" : "no";
};

// The folded columns (64 px strips); the ones marked isFolded start so.
const useFolded = (columns: BoardColumn[]): [Set<string>, (id: string) => void] => {
  const [folded, setFolded] = useState(
    () => new Set(columns.filter((c) => c.isFoldable && c.isFolded).map((c) => c.id)),
  );
  const fold = (id: string): void =>
    setFolded((was) => new Set(was.has(id) ? [...was].filter((each) => each !== id) : [...was, id]));
  return [folded, fold];
};

const useDrag = <C extends string, T>(
  root: RefObject<HTMLElement | null>,
  props: BoardProps<C, T>,
  mover: BoardMover<C>,
): DragState | null =>
  useBoardDrag(root, true, {
    targetsOf: (id) => {
      const item = props.items.find((each) => props.idOf(each) === id);
      return item === undefined ? [] : props.targetsOf(item);
    },
    onDrop: (id, to, handOff) => mover.start(id, to as C, handOff),
  });

const classOf = (isEntering: boolean, drag: DragState | null, extra: string | undefined): string =>
  [styles.board, isEntering ? styles.enter : "", drag ? styles.isDragging : "", extra ?? ""].join(" ");

// All the columns side by side; cards are dragged from one to another (docs/ux/maqueta/fb.js FB.board).
export const BoardDesktop = <C extends string, T>(props: BoardProps<C, T>): JSX.Element => {
  const root = useRef<HTMLDivElement>(null);
  const mover = useBoardMoves(root, props.items, props.onMove);
  const [folded, fold] = useFolded(props.columns);
  const isEntering = useEntering();
  const drag = useDrag(root, props, mover);
  const count = (id: string): number => props.items.filter((item) => props.columnOf(item) === id).length;
  const template = props.columns.map((c) => (folded.has(c.id) ? "64px" : "minmax(0, 1fr)")).join(" ");
  return (
    <div
      ref={root}
      class={classOf(isEntering, drag, props.class)}
      style={{ gridTemplateColumns: template }}
      aria-label={props.label}
    >
      {props.columns.map((column, index) => (
        <BoardLane
          key={column.id}
          column={column}
          index={index}
          isShown
          isFolded={folded.has(column.id)}
          mark={markOf(drag, column.id)}
          head={
            <BoardLaneHead
              column={column}
              count={count(column.id)}
              isFolded={folded.has(column.id)}
              onFold={() => fold(column.id)}
            />
          }
        >
          <BoardCards board={props} column={column} onPick={mover.start} />
        </BoardLane>
      ))}
    </div>
  );
};

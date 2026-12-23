// Phone: one column at a time; the pill and a sideways swipe change it; moves go by «Pasar a…».
import type { JSX, RefObject } from "preact";
import { useEffect, useLayoutEffect, useRef } from "preact/hooks";
import type { BoardProps } from "./Board";
import { BoardCards } from "./BoardCards";
import { BoardLane } from "./BoardLane";
import { BoardTabs } from "./BoardTabs";
import type { BoardColumn } from "./boardTypes";
import { fitHeight, slideTrack, type PhoneParts } from "./slideTrack";
import { useBoardMoves } from "./useBoardMoves";
import { useEntering } from "./useEntering";
import { usePhoneColumn, type PhoneColumn } from "./usePhoneColumn";
import { useSwipe } from "./useSwipe";
import styles from "./Board.module.css";

// Keeps the track, the pill and the height in step with the column shown, the window and the fonts.
const useTrack = (parts: () => PhoneParts, active: number): void => {
  const isFirst = useRef(true);
  useLayoutEffect(() => {
    slideTrack(parts(), active, isFirst.current);
    isFirst.current = false;
  }, [active]);
  useEffect(() => {
    const refit = (): void => slideTrack(parts(), active, true);
    const watcher = new ResizeObserver(() => fitHeight(parts(), active));
    const track = parts().track;
    if (track) watcher.observe(track);
    window.addEventListener("resize", refit);
    void document.fonts.ready.then(refit);
    return () => {
      watcher.disconnect();
      window.removeEventListener("resize", refit);
    };
  }, [active]);
};

interface PhoneRefs {
  view: RefObject<HTMLDivElement | null>;
  track: RefObject<HTMLDivElement | null>;
  strip: RefObject<HTMLDivElement | null>;
}

// The parts that slide: the pill's strip, the window (view) and the track of columns inside it.
const usePhoneTrack = (column: PhoneColumn, count: number): PhoneRefs => {
  const refs = {
    view: useRef<HTMLDivElement>(null),
    track: useRef<HTMLDivElement>(null),
    strip: useRef<HTMLDivElement>(null),
  };
  const parts = (): PhoneParts => ({
    view: refs.view.current,
    track: refs.track.current,
    strip: refs.strip.current,
  });
  useTrack(parts, column.active);
  useSwipe(refs.view, { parts, active: column.activeRef, count, onGo: column.go });
  return refs;
};

const PhoneHead = ({ column }: { column: BoardColumn }): JSX.Element | null =>
  column.phoneSubtitle === undefined || column.phoneSubtitle === "" ? null : (
    <div class={styles.head}>
      <span class={styles.sum}>{column.phoneSubtitle}</span>
    </div>
  );

export const BoardPhone = <C extends string, T>(props: BoardProps<C, T>): JSX.Element => {
  const { columns } = props;
  const root = useRef<HTMLDivElement>(null);
  const mover = useBoardMoves(root, props.items, props.onMove);
  const column = usePhoneColumn(columns, props.column, props.onColumnChange);
  const { active, go } = column;
  const { view, track, strip } = usePhoneTrack(column, columns.length);
  const isEntering = useEntering();
  const counts = columns.map((c) => props.items.filter((item) => props.columnOf(item) === c.id).length);
  return (
    <div ref={root} class={props.class} aria-label={props.label}>
      <BoardTabs
        columns={columns}
        counts={counts}
        active={active}
        label={props.label ?? ""}
        stripRef={strip}
        onPick={go}
      />
      <div ref={view} class={styles.view}>
        <div ref={track} class={`${styles.track} ${isEntering ? styles.enter : ""}`}>
          {columns.map((column, index) => (
            <BoardLane
              key={column.id}
              column={column}
              index={index}
              isShown={index === active}
              head={<PhoneHead column={column} />}
            >
              <BoardCards board={props} column={column} isTap onPick={mover.start} />
            </BoardLane>
          ))}
        </div>
      </div>
    </div>
  );
};

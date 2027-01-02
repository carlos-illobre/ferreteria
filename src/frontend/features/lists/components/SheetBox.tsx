// CU-27 RF-VP-12 RF-VP-26, ADR-0059 §5: the box a sheet scrolls in, the only thing that goes sideways, and which of its
// lines are in sight.
import type { JSX, RefObject, TargetedFocusEvent } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import type { Sheet } from "../createSheet";
import { columnsInSight, type ColumnRange } from "../sheetColumns";
import type { SheetSizes } from "../sheetSizes";
import { matchColumn } from "../matchColumn";
import {
  columnPlace,
  linesInSight,
  scrollToColumn,
  scrollToLine,
  scrollToMatch,
  type SheetSight,
} from "../sheetWindow";
import styles from "./Sheet.module.css";

// What the search finds in: the arrows go there from its field.
export const sheetGridId = "sheet-grid";

export interface SheetBoxProps {
  sheet: Sheet;
  sizes: SheetSizes;
  // What is over the lines: the letterhead and the header.
  drawTop: (columns: ColumnRange) => JSX.Element;
  drawLine: (line: number, columns: ColumnRange) => JSX.Element;
}

interface Boxes {
  box: RefObject<HTMLDivElement | null>;
  lines: RefObject<HTMLDivElement | null>;
}

interface BoxSight extends SheetSight {
  start: number;
}

// null until the box is in the page.
const sightOf = ({ box, lines }: Boxes, { sheet, sizes }: SheetBoxProps): BoxSight | null => {
  if (!box.current || !lines.current) return null;
  const start = lines.current.offsetTop;
  return {
    start,
    above: box.current.scrollTop - start,
    height: box.current.clientHeight,
    rowHeight: sizes.rowHeight,
    count: sheet.lines.value.length,
  };
};

interface Seen {
  lines: { from: number; to: number };
  columns: ColumnRange;
}

const none: Seen = { lines: { from: 0, to: 0 }, columns: { from: 0, to: 0 } };

// The lines and the columns in sight, again whenever the box scrolls or changes its size.
const useSight = (boxes: Boxes, props: SheetBoxProps): Seen & { look: () => void } => {
  const [seen, setSeen] = useState(none);
  const look = (): void => {
    const sight = sightOf(boxes, props);
    const box = boxes.box.current;
    if (!sight || !box) return;
    const columns = columnsInSight(props.sizes.widths, { left: box.scrollLeft, width: box.clientWidth });
    setSeen({ lines: linesInSight(sight), columns });
  };
  useLayoutEffect(() => {
    // Where it opens (RF-VP-12), before its first lines.
    boxes.box.current?.scrollTo(props.sizes.opensAt);
  }, []);
  useLayoutEffect(() => {
    look();
    const watcher = new ResizeObserver(look);
    if (boxes.box.current) watcher.observe(boxes.box.current);
    return () => watcher.disconnect();
  }, [props.sheet.lines.value]);
  return { ...seen, look };
};

const scrollTo = (box: HTMLElement, top: number | null, left: number | null): void =>
  box.scrollTo({ ...(top === null ? {} : { top }), ...(left === null ? {} : { left }) });

// RF-VP-16: the match it is at comes into sight, down and to the side.
const useMatch = (boxes: Boxes, props: SheetBoxProps): void => {
  const { sheet, sizes } = props;
  const { current, words } = sheet.search;
  const lines = sheet.lines.value;
  useLayoutEffect(() => {
    const sight = sightOf(boxes, props);
    const [box, at] = [boxes.box.current, current.value];
    if (at === undefined || !sight || !box) return;
    const top = scrollToMatch(lines.indexOf(at), sight, sizes.headHeight);
    const column = columnPlace(sizes.widths, matchColumn(sheet.tab.value, at, words.value));
    const left = scrollToColumn(column, { left: box.scrollLeft, width: box.clientWidth });
    scrollTo(box, top === null ? null : top + sight.start, left);
  }, [current.value, words.value, lines]);
};

// RF-LP-23: the row it was opened for comes with some over it.
const scrollFor = ({ askedRow, lines }: Sheet, line: number): typeof scrollToLine =>
  askedRow.value !== null && askedRow.value === lines.value[line] ? scrollToMatch : scrollToLine;

// RF-VP-26: the arrows go from row to row, and the box follows them.
const useKeys = (boxes: Boxes, props: SheetBoxProps): ((event: KeyboardEvent) => void) => {
  const { sheet, sizes } = props;
  const cursor = sheet.cursor.value;
  useLayoutEffect(() => {
    const sight = sightOf(boxes, props);
    if (cursor === null || !sight) return;
    const top = scrollFor(sheet, cursor)(cursor, sight, sizes.headHeight);
    if (top !== null) boxes.box.current?.scrollTo({ top: top + sight.start });
  }, [cursor]);
  return (event) => {
    const page = Math.floor((sightOf(boxes, props)?.height ?? 0) / sizes.rowHeight) - 2;
    const isDone = event.key === "Enter" ? sheet.openCursor() : sheet.move(event.key, page);
    if (isDone) event.preventDefault();
  };
};

// The arrows come in at the match it is at, only from the keyboard: with a tap the sheet would move under the finger, and
// the row touched would be another.
const comeIn = ({ currentTarget }: TargetedFocusEvent<HTMLElement>, sheet: Sheet): void => {
  if (sheet.cursor.value === null && currentTarget.matches(":focus-visible")) sheet.enter();
};

export const SheetBox = (props: SheetBoxProps): JSX.Element => {
  const { sheet, sizes } = props;
  const boxes: Boxes = { box: useRef<HTMLDivElement>(null), lines: useRef<HTMLDivElement>(null) };
  const { name, rows, columns } = sheet.tab.value;
  const lines = sheet.lines.value;
  const { lines: drawn, columns: range, look } = useSight(boxes, props);
  useMatch(boxes, props);
  const onKeyDown = useKeys(boxes, props);
  return (
    <div
      ref={boxes.box}
      id={sheetGridId}
      class={styles.box}
      role="grid"
      aria-label={name}
      aria-rowcount={rows.length}
      aria-colcount={columns.length}
      tabIndex={0}
      data-own-keys
      style={{ "--sheet-columns": sizes.widths.map((width) => `${width}px`).join(" ") }}
      onScroll={look}
      onKeyDown={onKeyDown}
      onFocus={(event) => comeIn(event, sheet)}
    >
      <div class={styles.inner}>
        {props.drawTop(range)}
        <div ref={boxes.lines} class={styles.lines} style={{ height: `${lines.length * sizes.rowHeight}px` }}>
          {lines.slice(drawn.from, drawn.to).map((_, index) => props.drawLine(drawn.from + index, range))}
        </div>
      </div>
    </div>
  );
};

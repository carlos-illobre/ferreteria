// CU-27 RF-VP-07 RF-VP-09 RF-VP-12 RF-VP-26, ADR-0059 §5: the sheet in its own box, the only thing that scrolls sideways.
// Only the rows in sight are in the page, so it has its own keys (data-own-keys): the arrows' mark cannot go to a row
// that is not there.
import type { JSX, RefObject } from "preact";
import { useLayoutEffect, useMemo, useRef, useState } from "preact/hooks";
import type { SheetTab } from "@shared/lists/sheetTypes";
import type { Sheet } from "../createSheet";
import { columnLetters } from "../sheetTexts";
import { sheetWidths } from "../sheetWidths";
import { linesInSight, scrollToLine, type SheetSight } from "../sheetWindow";
import { SheetLine } from "./SheetLine";
import styles from "./Sheet.module.css";

const rowHeight = 36;
const headHeight = 40;

// Without a known header, the letters of the columns stay on top (RF-VP-09).
const Letters = ({ tab }: { tab: SheetTab }): JSX.Element => (
  <div role="row" class={`${styles.line} ${styles.head} ${styles.letters}`}>
    <span class={styles.number} />
    {tab.columns.map(({ at }) => (
      <span key={at} role="columnheader" class={styles.cell}>
        {columnLetters(at)}
      </span>
    ))}
  </div>
);

const Top = ({ tab }: { tab: SheetTab }): JSX.Element => {
  const { head, rows } = tab;
  if (head === null) return <Letters tab={tab} />;
  return (
    <>
      {rows.slice(0, head).map((_, at) => (
        <SheetLine key={at} tab={tab} at={at} part="note" />
      ))}
      <SheetLine tab={tab} at={head} part="head" />
    </>
  );
};

interface Boxes {
  box: RefObject<HTMLDivElement | null>;
  lines: RefObject<HTMLDivElement | null>;
}

// null until the box is in the page.
const sightOf = ({ box, lines }: Boxes, count: number): (SheetSight & { start: number }) | null => {
  if (!box.current || !lines.current) return null;
  const start = lines.current.offsetTop;
  return {
    start,
    above: box.current.scrollTop - start,
    height: box.current.clientHeight,
    rowHeight,
    count,
  };
};

// The lines in sight, again whenever the box scrolls or changes its size.
const useSight = (boxes: Boxes, count: number): { from: number; to: number; look: () => void } => {
  const [lines, setLines] = useState({ from: 0, to: 0 });
  const look = (): void => {
    const sight = sightOf(boxes, count);
    if (sight) setLines(linesInSight(sight));
  };
  useLayoutEffect(() => {
    look();
    const watcher = new ResizeObserver(look);
    if (boxes.box.current) watcher.observe(boxes.box.current);
    return () => watcher.disconnect();
  }, [count]);
  return { ...lines, look };
};

// RF-VP-26: the arrows go from row to row, and the box follows them.
const useKeys = (sheet: Sheet, boxes: Boxes): ((event: KeyboardEvent) => void) => {
  const cursor = sheet.cursor.value;
  useLayoutEffect(() => {
    const sight = sightOf(boxes, sheet.lines.value.length);
    if (cursor === null || !sight) return;
    const top = scrollToLine(cursor, sight, headHeight);
    if (top !== null) boxes.box.current?.scrollTo({ top: top + sight.start });
  }, [cursor]);
  return (event) => {
    const page = Math.floor((sightOf(boxes, 0)?.height ?? 0) / rowHeight) - 2;
    if (sheet.move(event.key, page)) event.preventDefault();
  };
};

export const SheetGrid = ({ sheet }: { sheet: Sheet }): JSX.Element => {
  const boxes: Boxes = { box: useRef<HTMLDivElement>(null), lines: useRef<HTMLDivElement>(null) };
  const tab = sheet.tab.value;
  const lines = sheet.lines.value;
  const widths = useMemo(() => sheetWidths(tab), [tab]);
  const { from, to, look } = useSight(boxes, lines.length);
  const onKeyDown = useKeys(sheet, boxes);
  return (
    <div
      ref={boxes.box}
      class={styles.box}
      role="grid"
      aria-label={tab.name}
      aria-rowcount={tab.rows.length}
      aria-colcount={tab.columns.length}
      tabIndex={0}
      data-own-keys
      style={{ "--sheet-columns": widths.map((width) => `${width}px`).join(" ") }}
      onScroll={look}
      onKeyDown={onKeyDown}
    >
      <div class={styles.inner}>
        <Top tab={tab} />
        <div ref={boxes.lines} class={styles.lines} style={{ height: `${lines.length * rowHeight}px` }}>
          {lines.slice(from, to).map((at, index) => {
            const line = from + index;
            const isCursor = sheet.cursor.value === line;
            return <SheetLine key={at} tab={tab} at={at} isCursor={isCursor} top={line * rowHeight} />;
          })}
        </div>
      </div>
    </div>
  );
};

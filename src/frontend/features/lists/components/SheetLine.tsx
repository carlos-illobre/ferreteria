// CU-27 RF-VP-07 RF-VP-09 RF-VP-10 RF-VP-13 RF-VP-15 RF-VP-24: one row of a sheet: its number in the file and its cells.
import type { JSX } from "preact";
import { privacy } from "@lib/privacy/privacy";
import type { SheetRow, SheetTab } from "@shared/lists/sheetTypes";
import { hidesDigits } from "../hidesDigits";
import { isMarkable, markedParts } from "../markedParts";
import { drawnCells, headCells, isRight, isTableRow, lookOf, type DrawnCell } from "../sheetCells";
import { cellsInSight, type ColumnRange } from "../sheetColumns";
import styles from "./Sheet.module.css";

export interface SheetLineProps {
  tab: SheetTab;
  // Its place in the tab's rows.
  at: number;
  // The header, or a row over it (a letterhead, notes).
  part?: "head" | "note" | undefined;
  // What is searched, in a row that has it; and whether it is the match one is at (RF-VP-16).
  words?: string[] | undefined;
  isCurrent?: boolean;
  isCursor?: boolean;
  // The ones that are drawn (sheetColumns).
  columns: ColumnRange;
  // Pixels from the lines' start.
  top?: number;
  isOpen?: boolean;
  // Its data (RF-VP-21), from the column touched.
  onOpen?: (column: number) => void;
}

interface CellProps {
  cell: DrawnCell;
  role: "columnheader" | "gridcell";
  isPinned: boolean;
  isRight: boolean;
  words: string[] | undefined;
}

const Text = ({ cell, words }: Pick<CellProps, "cell" | "words">): JSX.Element => {
  const isPrivate = privacy.isPrivate.value;
  return (
    // Closing or opening the eye draws it again: it had changed this text's nodes.
    <span key={String(isPrivate)} class={styles.text}>
      {words && isMarkable(cell, isPrivate)
        ? markedParts(cell, words).map(({ text, isMarked }, at) =>
            isMarked ? <mark key={at}>{text}</mark> : text,
          )
        : cell.text}
    </span>
  );
};

const classOf = ({ cell, isPinned, isRight: isNumber }: CellProps): string => {
  const looks = [
    [isNumber, styles.isNumber],
    [isPinned, styles.isPinned],
    [cell.span > 1, styles.isWide],
  ];
  return [styles.cell, ...looks.flatMap(([isOn, name]) => (isOn ? [name] : []))].join(" ");
};

const Cell = (props: CellProps): JSX.Element => {
  const { at, span, text, isNumber } = props.cell;
  return (
    <span
      role={props.role}
      aria-colindex={at + 1}
      class={classOf(props)}
      // Its own place: the ones before it may not be drawn. The first is the row's number.
      style={{ gridColumn: `${at + 2} / span ${span}` }}
      // A header's name is no price, though it goes to the right over them.
      data-amount={(props.role === "gridcell" && hidesDigits(text, isNumber)) || undefined}
    >
      <Text cell={props.cell} words={props.words} />
    </span>
  );
};

const Cells = ({ tab, row, part, words, columns }: SheetLineProps & { row: SheetRow }): JSX.Element => {
  const isHead = part === "head";
  const pinned = isHead || row.products !== undefined ? tab.nameColumn : null;
  const cells = isHead
    ? headCells(tab, row)
    : drawnCells(row, tab.columns.length, part !== "note" && isTableRow(tab, row));
  return (
    <>
      {cellsInSight(cells, columns, pinned).map((cell) => (
        <Cell
          key={cell.at}
          cell={cell}
          role={isHead ? "columnheader" : "gridcell"}
          isRight={isHead ? cell.isNumber : isRight(tab, row, cell.at)}
          isPinned={cell.at === pinned}
          words={words}
        />
      ))}
    </>
  );
};

// A letterhead of one text stays in sight on the phone too, where the sheet opens away from its first column.
const isLetterhead = ({ part }: SheetLineProps, { cells }: SheetRow): boolean =>
  part === "note" && cells.filter(Boolean).length === 1;

const lineClassOf = (props: SheetLineProps, row: SheetRow): string => {
  const looks = [
    [props.isCursor, styles.isCursor],
    [props.isCurrent, styles.isCurrent],
    [props.isOpen, styles.isOpen],
    [props.onOpen !== undefined && row.cells.length > 0, styles.isAction],
    [isLetterhead(props, row), styles.isAlone],
  ];
  const look = styles[props.part ?? lookOf(props.tab, row)];
  return [styles.line, look, ...looks.flatMap(([isOn, name]) => (isOn ? [name] : []))].join(" ");
};

const columnOf = (event: MouseEvent): number => {
  const cell = (event.target as Element).closest("[aria-colindex]");
  return Number(cell?.getAttribute("aria-colindex") ?? 1) - 1;
};

export const SheetLine = (props: SheetLineProps): JSX.Element | null => {
  const { tab, at, top, onOpen } = props;
  const row = tab.rows[at];
  if (!row) return null;
  // An empty row has nothing to say.
  const open = onOpen && row.cells.length ? (event: MouseEvent) => onOpen(columnOf(event)) : undefined;
  return (
    <div
      role="row"
      aria-rowindex={at + 1}
      class={lineClassOf(props, row)}
      style={top === undefined ? undefined : { position: "absolute", top: `${top}px` }}
      onClick={open}
    >
      <span class={styles.number}>{row.n}</span>
      <Cells {...props} row={row} />
    </div>
  );
};

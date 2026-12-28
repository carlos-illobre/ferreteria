// CU-27 RF-VP-07 RF-VP-09 RF-VP-10 RF-VP-13 RF-VP-15 RF-VP-24: one row of a sheet: its number in the file and its cells.
import type { JSX } from "preact";
import type { SheetRow, SheetTab } from "@shared/lists/sheetTypes";
import { drawnCells, headCells, isRight, isTableRow, lookOf, type DrawnCell } from "../sheetCells";
import styles from "./Sheet.module.css";

export interface SheetLineProps {
  tab: SheetTab;
  // Its place in the tab's rows.
  at: number;
  // The header, or a row over it (a letterhead, notes).
  part?: "head" | "note" | undefined;
  isCursor?: boolean;
  // Pixels from the lines' start.
  top?: number;
}

interface CellProps {
  cell: DrawnCell;
  role: "columnheader" | "gridcell";
  isPinned: boolean;
  isRight: boolean;
}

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
      style={{ gridColumn: `span ${span}` }}
      data-amount={isNumber || undefined}
    >
      <span class={styles.text}>{text}</span>
    </span>
  );
};

const Cells = ({ tab, row, part }: Pick<SheetLineProps, "tab" | "part"> & { row: SheetRow }): JSX.Element => {
  const isHead = part === "head";
  const hasNames = isHead || row.products !== undefined;
  const cells = isHead
    ? headCells(tab, row)
    : drawnCells(row, tab.columns.length, part !== "note" && isTableRow(tab, row));
  return (
    <>
      {cells.map((cell) => (
        <Cell
          key={cell.at}
          cell={cell}
          role={isHead ? "columnheader" : "gridcell"}
          isRight={isHead ? cell.isNumber : isRight(tab, row, cell.at)}
          isPinned={hasNames && cell.at === tab.nameColumn}
        />
      ))}
    </>
  );
};

// A letterhead of one text stays in sight on the phone too, where the sheet opens away from its first column.
const lineClassOf = ({ tab, part, isCursor }: SheetLineProps, row: SheetRow): string => {
  const isAlone = part === "note" && row.cells.filter(Boolean).length === 1;
  return [
    styles.line,
    styles[part ?? lookOf(tab, row)],
    isCursor && styles.isCursor,
    isAlone && styles.isAlone,
  ]
    .filter(Boolean)
    .join(" ");
};

export const SheetLine = (props: SheetLineProps): JSX.Element | null => {
  const { tab, at, part, top } = props;
  const row = tab.rows[at];
  if (!row) return null;
  return (
    <div
      role="row"
      aria-rowindex={at + 1}
      class={lineClassOf(props, row)}
      style={top === undefined ? undefined : { position: "absolute", top: `${top}px` }}
    >
      <span class={styles.number}>{row.n}</span>
      <Cells tab={tab} row={row} part={part} />
    </div>
  );
};

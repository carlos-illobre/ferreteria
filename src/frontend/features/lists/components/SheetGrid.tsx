// CU-27 RF-VP-07 RF-VP-09, ADR-0059 §5: a sheet's letterhead, its header, always in sight, and its lines. Only the ones in
// sight are in the page, so the sheet has its own keys (data-own-keys): the arrows' mark cannot go to a row that is
// not there.
import type { JSX } from "preact";
import { useMemo } from "preact/hooks";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import type { SheetTab } from "@shared/lists/sheetTypes";
import type { Sheet } from "../createSheet";
import type { ColumnRange } from "../sheetColumns";
import { theme } from "@modules/ui-kit/client/theme/theme";
import { sheetSizes } from "../sheetSizes";
import { columnLetters } from "../sheetTexts";
import { SheetBox } from "./SheetBox";
import { SheetLine } from "./SheetLine";
import styles from "./Sheet.module.css";

// Without a known header, the letters of the columns stay on top (RF-VP-09).
const Letters = ({ tab, columns: { from, to } }: { tab: SheetTab; columns: ColumnRange }): JSX.Element => (
  <div role="row" class={`${styles.line} ${styles.head} ${styles.letters}`}>
    <span class={styles.number} />
    {tab.columns.slice(from, to).map(({ at }, index) => (
      <span key={at} role="columnheader" class={styles.cell} style={{ gridColumn: from + index + 2 }}>
        {columnLetters(at)}
      </span>
    ))}
  </div>
);

// Seeing only the rows that match, the letterhead goes too.
const Top = ({ sheet, columns }: { sheet: Sheet; columns: ColumnRange }): JSX.Element => {
  const tab = sheet.tab.value;
  const { head, rows } = tab;
  if (head === null) return <Letters tab={tab} columns={columns} />;
  return (
    <>
      {!sheet.isOnlyMatches.value &&
        rows
          .slice(0, head)
          .map((_, at) => <SheetLine key={at} tab={tab} at={at} part="note" columns={columns} />)}
      <SheetLine tab={tab} at={head} part="head" columns={columns} />
    </>
  );
};

export const SheetGrid = ({ sheet }: { sheet: Sheet }): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const tab = sheet.tab.value;
  const isLarge = theme.isLargeText.value;
  const sizes = useMemo(() => sheetSizes(tab, isPhone, isLarge), [tab, isPhone, isLarge]);
  const { matches, words, current } = sheet.search;
  const matched = useMemo(() => new Set(matches.value), [matches.value]);
  const drawLine = (line: number, columns: ColumnRange): JSX.Element => {
    const at = sheet.lines.value[line] as number;
    return (
      <SheetLine
        key={at}
        tab={tab}
        at={at}
        columns={columns}
        words={matched.has(at) ? words.value : undefined}
        isCurrent={current.value === at || sheet.askedRow.value === at}
        isCursor={sheet.cursor.value === line}
        isOpen={sheet.opened.value?.at === at}
        onOpen={(column) => {
          sheet.cursor.value = line;
          sheet.opened.value = { at, column };
        }}
        top={line * sizes.rowHeight}
      />
    );
  };
  return (
    <SheetBox
      sheet={sheet}
      sizes={sizes}
      drawTop={(columns) => <Top sheet={sheet} columns={columns} />}
      drawLine={drawLine}
    />
  );
};

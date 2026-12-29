// The months of a year, or a page of years; the ones with nothing to choose are off.
import type { JSX } from "preact";
import { isInRange } from "./calendarDates";
import { type CalendarPage, cellsOf, cellTexts } from "./calendarPages";
import type { CalendarProps } from "./Calendar";
import styles from "./Calendar.module.css";

export interface CalendarCellsProps {
  page: CalendarPage;
  calendar: CalendarProps;
  onPick: (cell: string) => void;
}

const Cell = ({ cell, page, calendar, onPick }: CalendarCellsProps & { cell: string }): JSX.Element => {
  const isToday = page.today.startsWith(cell);
  const { short, full } = cellTexts(cell);
  return (
    <button
      type="button"
      data-cell={cell}
      data-mark="grid"
      data-today={isToday ? "" : undefined}
      class={`${styles.day} ${styles.cell} ${isToday ? styles.isToday : ""}`}
      aria-pressed={String(calendar.value).startsWith(cell)}
      aria-label={full}
      disabled={!isInRange(cell, calendar)}
      onClick={() => onPick(cell)}
    >
      {short}
    </button>
  );
};

export const CalendarCells = (props: CalendarCellsProps): JSX.Element => (
  <div class={`${styles.grid} ${styles.isWide}`}>
    {cellsOf(props.page).map((cell) => (
      <Cell key={cell} cell={cell} {...props} />
    ))}
  </div>
);

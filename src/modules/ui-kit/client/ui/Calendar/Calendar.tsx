// A month to choose a day from, with the shortcuts under it; or, for a box of a month, a year to choose it from.
import type { ComponentChildren, JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import { monthOf } from "./calendarDates";
import { CalendarCells } from "./CalendarCells";
import { CalendarDays } from "./CalendarDays";
import { CalendarHead } from "./CalendarHead";
import { type CalendarPage, movedPage, stepsOfKey } from "./calendarPages";
import { CalendarQuick, type QuickDate } from "./CalendarQuick";
import type { DateKind } from "./dateKinds";
import { useCalendarFocus } from "./useCalendarFocus";
import styles from "./Calendar.module.css";

export type { QuickDate };

export interface CalendarProps {
  // The day chosen (ISO), or null to open on today's month.
  value: string | null;
  today: string;
  // The first and last days that can be chosen (ISO).
  min?: string | undefined;
  max?: string | undefined;
  title?: string | undefined;
  // Shortcuts under the month («Mañana», «En 3 días»). Missing: «Hoy» and «Ayer»; [] for none.
  quick?: QuickDate[] | undefined;
  // "month": months are chosen («2026-12»), and so are its value and its limits.
  kind?: DateKind | undefined;
  // Under the title: a box to type it.
  typed?: ComponentChildren;
  // The cursor goes in (default), or stays in the box it opened from.
  hasFocus?: boolean | undefined;
  onPick: (date: string) => void;
}

interface Pages {
  page: CalendarPage;
  // Which way it moved, so the days slide in from that side.
  step: number;
  open: (page: CalendarPage, step?: number) => void;
}

const usePages = ({ value, today, kind = "day" }: CalendarProps): Pages => {
  const at = (date: string): CalendarPage => ({
    ...{ view: kind === "day" ? "days" : "months", month: monthOf(date), today },
  });
  const [{ page, step }, setShown] = useState({ page: at(value ?? today), step: 0 });
  const open = (next: CalendarPage, moved = 0): void => setShown({ page: next, step: moved });
  // What is typed in the box moves it.
  useLayoutEffect(() => {
    if (value) open(at(value));
  }, [value]);
  return { page, step, open };
};

// The page a year opens, its months; or a month, its days.
const openedBy = (cell: string, page: CalendarPage): CalendarPage =>
  cell.length === 4
    ? { ...page, view: "months", month: { ...page.month, year: Number(cell) } }
    : { ...page, view: "days", month: monthOf(cell) };

export const Calendar = (props: CalendarProps): JSX.Element => {
  const { page, step, open } = usePages(props);
  // The day just chosen, which pops.
  const [picked, setPicked] = useState<string | null>(null);
  const { view, month } = page;
  const { ref, follow } = useCalendarFocus(props.hasFocus ?? true, `${view} ${month.year}-${month.month}`);
  const pick = (date: string): void => {
    setPicked(date);
    props.onPick(date);
  };
  const pickCell = (cell: string): void => {
    if (view === "months" && props.kind === "month") return pick(cell);
    follow();
    open(openedBy(cell, page));
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const steps = stepsOfKey(event, page, props);
    if (steps === null) return;
    event.preventDefault();
    if (steps === 0) return;
    follow();
    open(movedPage(page, steps), steps);
  };
  return (
    <div ref={ref} class={styles.calendar} onKeyDown={onKeyDown}>
      {props.title && <div class={styles.title}>{props.title}</div>}
      {props.typed}
      <CalendarHead page={page} range={props} onOpen={open} />
      {view === "days" ? (
        <CalendarDays {...props} {...{ month, step, picked }} onPick={pick} />
      ) : (
        <CalendarCells page={page} calendar={props} onPick={pickCell} />
      )}
      {props.kind !== "month" && <CalendarQuick {...props} onPick={pick} />}
    </div>
  );
};

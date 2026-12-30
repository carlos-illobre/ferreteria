// The weekdays and the days of the month; the ones out of range cannot be chosen.
import type { JSX } from "preact";
import { dateText } from "@modules/es-ar/shared/dateText";
import { isInRange, monthDays, type Month } from "./calendarDates";
import type { CalendarProps } from "./Calendar";
import { rangeProblem } from "./dateKinds";
import styles from "./Calendar.module.css";

export interface CalendarDaysProps extends CalendarProps {
  month: Month;
  // -1 or 1 after moving to another month (the days slide in from that side); 0 when it opened.
  step: number;
  picked: string | null;
}

const WEEK = ["L", "M", "M", "J", "V", "S", "D"];

const slideOf = (step: number): string =>
  (step > 0 ? styles.fromNext : step < 0 ? styles.fromPrev : "") ?? "";

const Day = ({ day, props }: { day: string; props: CalendarDaysProps }): JSX.Element => (
  <button
    type="button"
    data-day={day}
    data-mark="grid"
    data-today={day === props.today ? "" : undefined}
    class={`${styles.day} ${day === props.today ? styles.isToday : ""} ${day === props.picked ? styles.isPicked : ""}`}
    aria-pressed={day === props.value}
    aria-label={dateText(day)}
    disabled={!isInRange(day, props)}
    title={rangeProblem("day", day, props) ?? undefined}
    onClick={() => props.onPick(day)}
  >
    {Number(day.slice(8))}
  </button>
);

export const CalendarDays = (props: CalendarDaysProps): JSX.Element => {
  const { lead, days } = monthDays(props.month);
  return (
    <div
      key={`${props.month.year}-${props.month.month}`}
      class={`${styles.grid} ${slideOf(props.step)}`}
      data-mark-grid
    >
      {WEEK.map((weekday, index) => (
        <span key={`w${index}`} class={styles.weekday}>
          {weekday}
        </span>
      ))}
      {Array.from({ length: lead }, (_, index) => (
        <span key={`b${index}`} />
      ))}
      {days.map((day) => (
        <Day key={day} day={day} props={props} />
      ))}
    </div>
  );
};

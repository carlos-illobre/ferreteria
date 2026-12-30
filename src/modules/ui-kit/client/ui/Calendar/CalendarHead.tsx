// What the calendar shows, with the arrows to the ones around; its name opens the years, to go far at once.
import type { JSX } from "preact";
import { Icon } from "../Icon/Icon";
import type { DateRange } from "./calendarDates";
import { type CalendarPage, movedPage, neighborsOf, titleOf } from "./calendarPages";
import styles from "./Calendar.module.css";

export interface CalendarHeadProps {
  page: CalendarPage;
  range: DateRange;
  // Another page, and which way it is.
  onOpen: (page: CalendarPage, step?: number) => void;
}

const names = {
  days: ["Mes", "anterior"],
  months: ["Año", "anterior"],
  years: ["Años", "anteriores"],
} as const;
const nextWords = { days: "siguiente", months: "siguiente", years: "siguientes" } as const;

export const CalendarHead = ({ page, range, onOpen }: CalendarHeadProps): JSX.Element => {
  const { hasPrev, hasNext } = neighborsOf(page, range);
  const [what, before] = names[page.view];
  return (
    <div class={styles.head}>
      <button
        type="button"
        class={styles.nav}
        aria-label={`${what} ${before}`}
        disabled={!hasPrev}
        onClick={() => onOpen(movedPage(page, -1), -1)}
      >
        <Icon name="chevron-left" />
      </button>
      {page.view === "years" ? (
        <span class={styles.month}>{titleOf(page)}</span>
      ) : (
        <button
          type="button"
          class={`${styles.month} ${styles.toYears}`}
          title="Elegir el año"
          onClick={() => onOpen({ ...page, view: "years" })}
        >
          <span aria-live="polite">{titleOf(page)}</span>
          <Icon name="chevron-down" size="s" />
        </button>
      )}
      <button
        type="button"
        class={styles.nav}
        aria-label={`${what} ${nextWords[page.view]}`}
        disabled={!hasNext}
        onClick={() => onOpen(movedPage(page, 1), 1)}
      >
        <Icon name="chevron-right" />
      </button>
    </div>
  );
};

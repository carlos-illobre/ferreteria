import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { Icon } from "../Icon/Icon";
import { isoOf } from "@shared/dates/isoOf";
import { addMonths, monthDays, monthOf, MONTHS, type Month } from "./calendarDates";
import { CalendarDays } from "./CalendarDays";
import { CalendarQuick, type QuickDate } from "./CalendarQuick";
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
  onPick: (date: string) => void;
}

const lastDay = (month: Month): string => monthDays(month).days.at(-1) ?? "";

// Months before min or after max are not offered.
const navOf = (month: Month, { min, max }: Pick<CalendarProps, "min" | "max">) => ({
  hasPrev: !min || isoOf(month.year, month.month, 1) > min,
  hasNext: !max || lastDay(month) < max,
});

interface HeadProps {
  month: Month;
  hasPrev: boolean;
  hasNext: boolean;
  onMove: (months: number) => void;
}

const Head = ({ month, hasPrev, hasNext, onMove }: HeadProps): JSX.Element => (
  <div class={styles.head}>
    <button
      type="button"
      class={styles.nav}
      aria-label="Mes anterior"
      disabled={!hasPrev}
      onClick={() => onMove(-1)}
    >
      <Icon name="chevron-left" />
    </button>
    <span class={styles.month} aria-live="polite">{`${MONTHS[month.month]} ${month.year}`}</span>
    <button
      type="button"
      class={styles.nav}
      aria-label="Mes siguiente"
      disabled={!hasNext}
      onClick={() => onMove(1)}
    >
      <Icon name="chevron-right" />
    </button>
  </div>
);

// The chosen day (or else the first that can be) takes the focus, so the keyboard goes on from there.
const useFocusDay = (): { current: HTMLDivElement | null } => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const timer = setTimeout(() => {
      const box = ref.current;
      const day =
        box?.querySelector<HTMLElement>("[data-day][aria-pressed=true]") ??
        box?.querySelector<HTMLElement>("[data-day]:not(:disabled)");
      day?.focus({ preventScroll: true });
    }, 40);
    return () => clearTimeout(timer);
  }, []);
  return ref;
};

// A month to choose a day from, with the shortcuts under it (docs/ux/maqueta/fb.js FB.calendar).
export const Calendar = (props: CalendarProps): JSX.Element => {
  const [month, setMonth] = useState<Month>(monthOf(props.value ?? props.today));
  // Which way the month moved, so the days slide in from that side.
  const [step, setStep] = useState(0);
  // The day just chosen, which pops.
  const [picked, setPicked] = useState<string | null>(null);
  const ref = useFocusDay();
  const pick = (date: string): void => {
    setPicked(date);
    props.onPick(date);
  };
  const move = (months: number): void => {
    setStep(months);
    setMonth(addMonths(month, months));
  };
  return (
    <div ref={ref} class={styles.calendar}>
      {props.title && <div class={styles.title}>{props.title}</div>}
      <Head month={month} {...navOf(month, props)} onMove={move} />
      <CalendarDays {...props} month={month} step={step} picked={picked} onPick={pick} />
      <CalendarQuick {...props} onPick={pick} />
    </div>
  );
};

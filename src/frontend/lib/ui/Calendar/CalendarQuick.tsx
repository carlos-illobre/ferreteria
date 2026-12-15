import type { JSX } from "preact";
import { Chip } from "../Chip/Chip";
import type { CalendarProps } from "./Calendar";
import { addDays } from "@shared/dates/addDays";
import { isInRange } from "./calendarDates";
import styles from "./Calendar.module.css";

export interface QuickDate {
  label: string;
  date: string;
}

// «Hoy» and «Ayer» unless the screen gives its own (an empty list shows none), as in the mockup.
const quickOf = ({ quick, today }: CalendarProps): QuickDate[] =>
  quick ?? [
    { label: "Hoy", date: today },
    { label: "Ayer", date: addDays(today, -1) },
  ];

// The usual days in one tap; only the ones that can be chosen (docs/ux/maqueta/fb.js .fb-cal-foot).
export const CalendarQuick = (props: CalendarProps): JSX.Element | null => {
  const shown = quickOf(props).filter(({ date }) => isInRange(date, props));
  if (!shown.length) return null;
  return (
    <div class={styles.foot}>
      {shown.map(({ label, date }) => (
        <Chip key={date} isSelected={date === props.value} onClick={() => props.onPick(date)}>
          {label}
        </Chip>
      ))}
    </div>
  );
};

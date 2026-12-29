// A date that is always one that can be chosen: out of it the box says «Jue 10/12/2026», and what is typed counts on leaving it,
// or it goes back to the one it had.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { dateText } from "@modules/es-ar/shared/dateText";
import type { CalendarProps } from "./Calendar";
import { DateBox } from "./DateBox";
import { chosenDate, dateKinds, dateProblem } from "./dateKinds";

export interface DateFieldProps extends Pick<CalendarProps, "today" | "min" | "max" | "quick"> {
  // The day shown (ISO); null while nobody chose it.
  value: string | null;
  // What the day is («Vence», «Día de las ventas»): read aloud, and the sheet's title on the phone.
  label: string;
  // So a Field label focuses it.
  id?: string | undefined;
  onPick: (date: string) => void;
}

export const DateField = ({ value, onPick, ...props }: DateFieldProps): JSX.Element => {
  const [draft, setDraft] = useState<string | null>(null);
  const pick = (day: string): void => {
    setDraft(null);
    if (day !== value) onPick(day);
  };
  const leave = (): void => {
    const day = draft === null ? null : chosenDate("day", draft, props);
    if (day) pick(day);
    else setDraft(null);
  };
  const shown = value ? { text: dateKinds.day.write(value), idleText: dateText(value) } : { text: "" };
  // Wrong only once it is typed whole.
  const isWrong = (typed: string): boolean => typed.length >= 10 && dateProblem("day", typed, props) !== null;
  return (
    <DateBox
      {...{ ...props, ...shown, ...(draft !== null && { text: draft }) }}
      kind="day"
      isQuiet
      isInvalid={isWrong(draft ?? "")}
      onInput={setDraft}
      onLeave={leave}
      onPick={pick}
    />
  );
};

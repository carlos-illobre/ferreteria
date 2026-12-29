// A date in a form that is still being filled in: its value is what is typed, whole or not. On leaving it, it is written with its
// bars, or it says what is wrong.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { ErrorText } from "../ErrorText/ErrorText";
import type { CalendarProps } from "./Calendar";
import { DateBox } from "./DateBox";
import { type DateKind, dateKinds, dateProblem } from "./dateKinds";

export interface DateInputProps extends Pick<CalendarProps, "today" | "min" | "max" | "quick"> {
  // A month is typed «12/2026», and its limits are months («2026-12»).
  kind?: DateKind;
  value: string;
  label: string;
  id?: string | undefined;
  onInput: (typed: string) => void;
}

export const DateInput = ({ kind = "day", value, onInput, ...props }: DateInputProps): JSX.Element => {
  const [isLeft, setLeft] = useState(false);
  const { read, write } = dateKinds[kind];
  const problem = isLeft ? dateProblem(kind, value, props) : null;
  const leave = (): void => {
    setLeft(true);
    const iso = read(value);
    if (iso && write(iso) !== value) onInput(write(iso));
  };
  return (
    <>
      <DateBox
        {...{ ...props, kind, text: value, isInvalid: problem !== null, onLeave: leave }}
        onInput={(typed) => {
          setLeft(false);
          onInput(typed);
        }}
        onPick={(iso) => onInput(write(iso))}
      />
      {problem && <ErrorText>{problem}</ErrorText>}
    </>
  );
};

// A date in a form that is still being filled in: its value is what is typed, whole or not. On leaving it, it is written with its
// bars, or it says what is wrong.
import type { JSX } from "preact";
import { useContext, useState } from "preact/hooks";
import { ErrorText } from "../ErrorText/ErrorText";
import { FormContext } from "../FormCheck/FormContext";
import type { BoxProblem } from "../FormCheck/boxProblem";
import { useBoxProblem } from "../FormCheck/useBoxProblem";
import { useOwnProblem } from "../FormCheck/useOwnProblem";
import type { CalendarProps } from "./Calendar";
import { DateBox, type DateBoxProps } from "./DateBox";
import { type DateKind, dateKinds, dateProblem } from "./dateKinds";

export interface DateInputProps extends Pick<CalendarProps, "today" | "min" | "max" | "quick"> {
  // A month is typed «12/2026», and its limits are months («2026-12»).
  kind?: DateKind;
  value: string;
  label: string;
  id?: string | undefined;
  onInput: (typed: string) => void;
}

const boxOf = (
  said: BoxProblem | null,
  own: string | null,
): Pick<DateBoxProps, "isInvalid" | "problem" | "problemId"> =>
  said
    ? { isInvalid: true, problem: said.text, problemId: said.id }
    : { isInvalid: own !== null, problem: own };

// What it says: in a form that is checked, its Field says it (RF-GE-14); elsewhere, itself, once it is left.
const useProblem = (kind: DateKind, { value, ...props }: Omit<DateInputProps, "kind" | "onInput">) => {
  const form = useContext(FormContext);
  const [isLeft, setLeft] = useState(false);
  // Its limits are the form's to say, with why.
  const isOfForm = useOwnProblem(props.id, dateProblem(kind, value, {}));
  const said = useBoxProblem(props.id);
  const own = isLeft && !isOfForm ? dateProblem(kind, value, props) : null;
  return {
    ...{ own, box: boxOf(said, own), setLeft },
    // On the phone it is typed in the sheet: the form does not see the cursor leave.
    leave: () => {
      setLeft(true);
      if (props.id) form?.leave(props.id);
    },
  };
};

export const DateInput = ({ kind = "day", onInput, ...props }: DateInputProps): JSX.Element => {
  const { value, ...others } = props;
  const { read, write } = dateKinds[kind];
  const { own, box, setLeft, leave } = useProblem(kind, props);
  const onLeave = (): void => {
    leave();
    const iso = read(value);
    if (iso && write(iso) !== value) onInput(write(iso));
  };
  return (
    <>
      <DateBox
        {...{ ...others, kind, text: value, ...box, onLeave }}
        onInput={(typed) => {
          setLeft(false);
          onInput(typed);
        }}
        onPick={(iso) => onInput(write(iso))}
      />
      {own && <ErrorText>{own}</ErrorText>}
    </>
  );
};

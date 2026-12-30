// A date, or a month, that is always one that can be chosen: out of it the box says «Jue 10/12/2026», and what is typed counts on
// leaving it. What does not goes back to the one it had and says why; in a form that is checked it stays, and nothing is saved.
import type { JSX } from "preact";
import { useContext, useState } from "preact/hooks";
import { ErrorText } from "../ErrorText/ErrorText";
import { FormContext } from "../FormCheck/FormContext";
import { useBoxProblem } from "../FormCheck/useBoxProblem";
import { useOwnProblem } from "../FormCheck/useOwnProblem";
import type { CalendarProps } from "./Calendar";
import { DateBox, type DateBoxProps } from "./DateBox";
import { chosenDate, type DateKind, dateKinds, dateProblem } from "./dateKinds";
import styles from "./DateBox.module.css";

export interface DateFieldProps extends Pick<CalendarProps, "today" | "min" | "max" | "quick"> {
  // A month is «2026-12», and so are its limits.
  kind?: DateKind;
  // The day shown (ISO); null while nobody chose it.
  value: string | null;
  // What the day is («Vence», «Día de las ventas»): read aloud, and the sheet's title on the phone.
  label: string;
  // So a Field label focuses it.
  id?: string | undefined;
  onPick: (date: string) => void;
}

type Kinded = DateFieldProps & { kind: DateKind };

interface Draft {
  draft: string | null;
  // What is wrong with it: once it is typed whole, in the calendar; once it is left, under the box.
  problem: string | null;
  left: string | null;
  type: (typed: string) => void;
  leave: () => void;
  pick: (date: string) => void;
}

const useDraft = (props: Kinded): Draft => {
  const { kind, value, id, onPick } = props;
  const [draft, setDraft] = useState<string | null>(null);
  const [left, setLeft] = useState<string | null>(null);
  const typed = draft ?? "";
  const wrong = dateProblem(kind, typed, props);
  const isOfForm = useOwnProblem(id, wrong);
  const pick = (date: string): void => {
    setDraft(null);
    setLeft(null);
    if (date !== value) onPick(date);
  };
  const leave = (): void => {
    const date = chosenDate(kind, typed, props);
    if (date) return pick(date);
    if (draft !== null) setLeft(wrong);
    if (!wrong || !isOfForm) setDraft(null);
  };
  const type = (next: string): void => {
    setLeft(null);
    setDraft(next);
  };
  const isWhole = typed.length >= dateKinds[kind].placeholder.length;
  return { draft, problem: isWhole ? wrong : left, left, type, leave, pick };
};

const shownOf = ({ kind, value }: Kinded, draft: string | null): Pick<DateBoxProps, "text" | "idleText"> => {
  if (draft !== null) return { text: draft };
  return value ? { text: dateKinds[kind].write(value), idleText: dateKinds[kind].idle(value) } : { text: "" };
};

// Once it goes back to the one it had, that one is right.
const isWrong = (draft: string | null, problem: string | null): boolean => draft !== null && problem !== null;

const KindedField = (props: Kinded): JSX.Element => {
  const { kind, id, today, min, max, quick, label } = props;
  const form = useContext(FormContext);
  const { draft, problem, left, type, leave, pick } = useDraft(props);
  // In a form that is checked, its Field says it.
  const said = useBoxProblem(id);
  return (
    <span class={styles.field}>
      <DateBox
        {...{ kind, id, today, min, max, quick, label, problem, problemId: said?.id, onPick: pick }}
        {...shownOf(props, draft)}
        isQuiet
        isInvalid={said !== null || isWrong(draft, problem)}
        onInput={type}
        onLeave={() => {
          leave();
          // On the phone it is typed in the sheet: the form does not see the cursor leave.
          if (id) form?.leave(id);
        }}
      />
      {said === null && left && <ErrorText>{left}</ErrorText>}
    </span>
  );
};

export const DateField = ({ kind = "day", ...props }: DateFieldProps): JSX.Element => (
  <KindedField {...props} kind={kind} />
);

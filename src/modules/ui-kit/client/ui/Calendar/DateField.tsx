// A date, or a month, that is always one that can be chosen: out of it the box says «Jue 10/12/2026», and what is typed counts on
// leaving it. What does not goes back to the one it had and says why; in a form that is checked it stays, and nothing is saved.
import type { JSX } from "preact";
import { useContext, useState } from "preact/hooks";
import { ErrorText } from "../ErrorText/ErrorText";
import { FormContext } from "../FormCheck/FormContext";
import { useBoxProblem } from "../FormCheck/useBoxProblem";
import { useOwnProblem } from "../FormCheck/useOwnProblem";
import type { CalendarProps } from "./Calendar";
import { DateBox } from "./DateBox";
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

interface Draft {
  draft: string | null;
  // What is wrong with it: said once it is typed whole, or left.
  problem: string | null;
  type: (typed: string) => void;
  leave: () => void;
  pick: (date: string) => void;
}

const useDraft = ({ kind = "day", value, id, onPick, ...range }: DateFieldProps): Draft => {
  const form = useContext(FormContext);
  const [draft, setDraft] = useState<string | null>(null);
  const [left, setLeft] = useState<string | null>(null);
  const wrong = dateProblem(kind, draft ?? "", range);
  const isOfForm = useOwnProblem(id, wrong);
  const isWhole = (draft ?? "").length >= dateKinds[kind].placeholder.length;
  const pick = (date: string): void => {
    setDraft(null);
    setLeft(null);
    if (date !== value) onPick(date);
  };
  const leave = (): void => {
    if (id) form?.leave(id);
    if (draft === null) return;
    const date = chosenDate(kind, draft, range);
    if (date) return pick(date);
    setLeft(wrong);
    if (!wrong || !isOfForm) setDraft(null);
  };
  const type = (typed: string): void => {
    setLeft(null);
    setDraft(typed);
  };
  return { draft, problem: left ?? (isWhole ? wrong : null), type, leave, pick };
};

export const DateField = (props: DateFieldProps): JSX.Element => {
  const { kind = "day", value, id, today, min, max, quick, label } = props;
  const { draft, problem, type, leave, pick } = useDraft(props);
  const said = useBoxProblem(id);
  const { write, idle } = dateKinds[kind];
  const shown = value ? { text: write(value), idleText: idle(value) } : { text: "" };
  return (
    <span class={styles.field}>
      <DateBox
        {...{ kind, id, today, min, max, quick, label, problem, problemId: said?.id }}
        {...(draft === null ? shown : { text: draft })}
        isQuiet
        isInvalid={Boolean(said) || (draft !== null && problem !== null)}
        onInput={type}
        onLeave={leave}
        onPick={pick}
      />
      {problem && !said && <ErrorText>{problem}</ErrorText>}
    </span>
  );
};

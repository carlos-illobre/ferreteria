// RF-GE-17: a question that one tap answers, in its own row and without a window: a yes or no, or one of a few options, next to the question
// or under it if they are long. Each tap is an answer: whoever asks saves it and offers «Deshacer».
import type { ComponentChildren, JSX } from "preact";
import text from "../../theme/text.module.css";
import { ChipGroup } from "../ChipGroup/ChipGroup";
import { Segmented } from "../Segmented/Segmented";
import styles from "./AnswerRow.module.css";
import { hasRoomBeside } from "./hasRoomBeside";
import { yesNo } from "./yesNo";

export interface AnswerRowProps {
  question: string;
  // Read aloud for the options, if the question is said another way.
  label?: string;
  // After the question: how it stands.
  mark?: ComponentChildren;
  // What it is for, and what was answered (since when it counts).
  detail?: ComponentChildren;
  note?: ComponentChildren;
  // A yes or no, unless others are given.
  options?: { value: string; label: string }[];
  // "": nobody answered yet.
  value: string;
  // After the options («Confirmar»).
  end?: ComponentChildren;
  // What an answer opens, under the row.
  children?: ComponentChildren;
  onAnswer: (value: string) => void;
}

const Question = ({ question, mark, detail, note }: AnswerRowProps): JSX.Element => (
  <span class={styles.question}>
    <span class={`${text.row} ${styles.line}`}>
      {question}
      {mark}
    </span>
    {detail && <span class={text.quieter}>{detail}</span>}
    {note && <span class={text.quieter}>{note}</span>}
  </span>
);

const AnswerOptions = (props: AnswerRowProps & { isBeside: boolean }): JSX.Element => {
  const { question, label = question, options = yesNo.options, value, onAnswer } = props;
  const group = { label, options, value, onChange: onAnswer };
  return props.isBeside ? <Segmented {...group} /> : <ChipGroup {...group} />;
};

export const AnswerRow = (props: AnswerRowProps): JSX.Element => {
  const isBeside = hasRoomBeside(props.options ?? yesNo.options);
  return (
    <div class={`${styles.row} ${isBeside ? "" : styles.isUnder}`}>
      <Question {...props} />
      <span class={styles.line}>
        <AnswerOptions {...props} isBeside={isBeside} />
        {props.end}
      </span>
      {props.children && <div class={styles.after}>{props.children}</div>}
    </div>
  );
};

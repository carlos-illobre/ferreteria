// CU-04 RF-LP-21: the answers of a question: its options, each one a tap, and the ways out: «Ninguno de estos», «No sé» and another product.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, ForeignText } from "@modules/ui-kit/client/ui/index";
import type { QuestionOption, SheetQuestion } from "@shared/lists/sheetPathTypes";
import { usePath } from "../usePath";
import styles from "./Path.module.css";

interface Asked {
  question: SheetQuestion;
}

const Option = ({ option: { id, text: said, note, isMoney } }: { option: QuestionOption }): JSX.Element => {
  const { choose, sending } = usePath();
  const isGoing = sending.value === id;
  return (
    <button
      type="button"
      class={`${styles.option} ${isMoney ? styles.isMoney : ""} ${isGoing ? styles.isGoing : ""}`}
      data-mark
      aria-busy={isGoing}
      onClick={() => choose(id)}
    >
      <span class={styles.said}>
        <ForeignText>{said}</ForeignText>
      </span>
      {note && (
        <span class={text.quiet}>
          <ForeignText>{note}</ForeignText>
        </span>
      )}
    </button>
  );
};

// Up to four, in a row; more, in rows of three.
export const PathOptions = ({ question: { options, ask } }: Asked): JSX.Element => (
  <div
    class={styles.options}
    role="group"
    aria-label={ask}
    style={{ "--options": options.length > 4 ? 3 : options.length }}
  >
    {options.map((option) => (
      <Option key={option.id} option={option} />
    ))}
  </div>
);

export const PathOuts = ({ question }: Asked): JSX.Element => {
  const path = usePath();
  return (
    <div class={styles.outs}>
      {question.other && <Button onClick={() => (path.told.value = "")}>{question.other.label}</Button>}
      <Button isBusy={path.sending.value === "unknown"} onClick={path.sayUnknown}>
        No sé
      </Button>
      <span class={`${text.quieter} ${styles.outsNote}`}>{question.unknownNote}</span>
      {question.hasAnotherProduct && (
        <Button
          class={styles.another}
          variant="plain"
          size="sm"
          icon="refresh-cw"
          onClick={path.seeAnotherProduct}
        >
          Ver otro producto
        </Button>
      )}
    </div>
  );
};

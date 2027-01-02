// CU-04 RF-LP-06 RF-LP-20 RF-LP-21 ADR-0067 §5 (6): one question about a sheet, with the row it is about in sight. One tap answers; nobody types a price.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  Button,
  Card,
  CardBody,
  ForeignText,
  Notice,
  Pill,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import type { SheetQuestion } from "@shared/lists/sheetPathTypes";
import { solvesText, turnText } from "../pathTexts";
import { usePath } from "../usePath";
import { PathOptions, PathOuts } from "./PathOptions";
import { PathPiece } from "./PathPiece";
import { PathTelling } from "./PathTelling";
import styles from "./Path.module.css";

interface Asked {
  question: SheetQuestion;
}

const Turn = ({ question }: Asked): JSX.Element => (
  <div class={styles.top}>
    <Pill tone="brand">{turnText(question)}</Pill>
    {!useViewport().isPhone.value && (
      <span class={`${text.quieter} ${styles.from}`}>
        <ForeignText>{usePath().path.value.file}</ForeignText>
      </span>
    )}
  </div>
);

const Foreign = ({ children }: { children: string }): JSX.Element => (
  <span class={text.quiet}>
    <ForeignText>{children}</ForeignText>
  </span>
);

const Head = ({ question }: Asked): JSX.Element => (
  <div class={styles.heads}>
    <Turn question={question} />
    <h2 class={styles.ask}>{question.ask}</h2>
    {/* What is wrong with this row («La planilla escribe «U$S» con el precio»): in sight, on the phone too. */}
    {question.why && <Foreign>{question.why}</Foreign>}
    {question.hint && <Foreign>{question.hint}</Foreign>}
    {question.unknownBy && <span class={text.quiet}>{`${question.unknownBy} contestó «No sé».`}</span>}
  </div>
);

// Said against what the sheet was read as: it is asked again, with another product.
const Again = ({ question: { notice } }: Asked): JSX.Element | null =>
  notice ? (
    <Notice tone="urgent" icon="triangle-alert">
      {notice}
    </Notice>
  ) : null;

const Product = ({ question: { product } }: Asked): JSX.Element | null =>
  product && (
    <div class={styles.product}>
      <span class={text.row}>
        <ForeignText>{product.name}</ForeignText>
      </span>
      <span class={text.quieter}>
        <ForeignText>{product.note}</ForeignText>
      </span>
    </div>
  );

// «Casi todos los precios bajan»: a few, before and now.
const Changes = ({ question: { changes } }: Asked): JSX.Element | null =>
  changes.length === 0 ? null : (
    <ul class={styles.changes}>
      {changes.map(({ name, before, now }) => (
        <li key={name}>
          <span class={text.quiet}>
            <ForeignText>{name}</ForeignText>
          </span>
          <span class={styles.change}>
            <s>{before}</s> <b>{now}</b>
          </span>
        </li>
      ))}
    </ul>
  );

// What this person said to the one before, to take it back.
const Before = (): JSX.Element | null => {
  const { path, sending, undo } = usePath();
  const last = path.value.undo;
  if (!last) return null;
  return (
    <Notice
      icon="check"
      action={
        <Button size="sm" icon="undo-2" isBusy={sending.value === "undo"} onClick={undo}>
          Deshacer
        </Button>
      }
    >
      {"Contestaste: "}
      <b>
        <ForeignText>{last.text}</ForeignText>
      </b>
    </Notice>
  );
};

const Answers = ({ question }: Asked): JSX.Element => {
  const solves = solvesText(question);
  return (
    <>
      <PathOptions question={question} />
      {solves && <span class={text.quiet}>{solves}</span>}
      <PathOuts question={question} />
    </>
  );
};

export const PathQuestion = (): JSX.Element | null => {
  const { path, told, product } = usePath();
  const { step } = path.value;
  if (step.kind !== "question") return null;
  const { question } = step;
  return (
    <div class={styles.question} key={`${question.id} ${product.value}`}>
      <Before />
      <Card isPop isPopBackwards>
        <CardBody gap="s4">
          <Head question={question} />
          <Again question={question} />
          <Product question={question} />
          <Changes question={question} />
          {told.value === null ? <Answers question={question} /> : <PathTelling question={question} />}
        </CardBody>
      </Card>
      {question.piece && <PathPiece piece={question.piece} canPoint={question.canPoint} />}
    </div>
  );
};

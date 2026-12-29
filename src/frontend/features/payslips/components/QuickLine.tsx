// RF-RS-60 RF-RS-61 RF-RS-67: a datum answered in its own row, in the list of what is missing and in the card of its owner.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { LinkButton } from "@modules/ui-kit/client/ui/index";
import type { QuickAnswers } from "../createQuickAnswers";
import { datumTexts } from "../datumTexts";
import { quickContent, type QuickDatum } from "../quickDatum";
import { type AskedRow, type QuickRow, quickRow } from "../quickRow";
import { QuickAfter } from "./QuickAfter";
import { QuickControl } from "./QuickControl";
import { StatePill } from "./StatePill";
import styles from "../Payslips.module.css";

export interface QuickLineProps {
  ask: AskedRow;
  quick: QuickDatum;
  answers: QuickAnswers;
  // Opens its window, to change it from a later month on (RF-RS-63).
  onOpen: () => void;
}

const Since = ({ row, onOpen }: { row: QuickRow; onOpen: () => void }): JSX.Element | null =>
  row.since === null ? null : (
    <span class={text.quieter}>
      {row.canPickMonth ? <LinkButton onClick={onOpen}>{row.since}</LinkButton> : row.since}
    </span>
  );

const Head = ({ ask, row, onOpen }: Pick<QuickLineProps, "ask" | "onOpen"> & { row: QuickRow }) => {
  const { name, ask: asked = name, why } = datumTexts[ask.setting];
  return (
    <span class={styles.two}>
      <span class={`${text.row} ${styles.wrap}`}>
        {asked}
        {row.state && <StatePill state={row.state} />}
      </span>
      {row.state && <span class={text.quieter}>{why}</span>}
      <Since {...{ row, onOpen }} />
    </span>
  );
};

export const QuickLine = ({ ask, quick, answers, onOpen }: QuickLineProps): JSX.Element => {
  const row = quickRow(ask, quick, answers.answerTo(ask));
  // Another answer starts without what the one before added.
  const save = (value: string, until: string | null = null): void =>
    answers.answer(ask, { content: quickContent(value), until });
  return (
    <div class={`${styles.missing} ${quick.isShort ? "" : styles.isStacked}`}>
      <Head {...{ ask, row, onOpen }} />
      <QuickControl {...{ ask, quick, row }} onPick={save} onConfirm={() => answers.confirm(ask)} />
      {row.after && (
        <QuickAfter
          key={String(row.until)}
          {...{ field: row.after, until: row.until }}
          onSave={(month) => save(row.value, month)}
        />
      )}
    </div>
  );
};

// RF-RS-60 RF-RS-61 RF-RS-73 RF-GE-17: a datum answered in its own row, in the list of what is missing and in the card of its owner. One that
// only comes proposed is also confirmed here.
import type { JSX } from "preact";
import { AnswerRow, Button, LinkButton } from "@modules/ui-kit/client/ui/index";
import type { QuickAnswers } from "../createQuickAnswers";
import { datumTexts } from "../datumTexts";
import { quickContent, type QuickDatum } from "../quickDatum";
import { type AskedRow, type QuickRow, quickRow } from "../quickRow";
import { QuickAfter } from "./QuickAfter";
import { StatePill } from "./StatePill";

export interface QuickLineProps {
  ask: AskedRow;
  quick: QuickDatum;
  answers: QuickAnswers;
  // Opens its window, to change it from a later month on (RF-RS-63).
  onOpen: () => void;
}

const Confirm = ({ onClick }: { onClick: () => void }): JSX.Element => (
  <Button size="sm" icon="check" onClick={onClick}>
    Confirmar
  </Button>
);

const Since = ({ row, onOpen }: { row: QuickRow; onOpen: () => void }): JSX.Element =>
  row.canPickMonth ? <LinkButton onClick={onOpen}>{row.since}</LinkButton> : <>{row.since}</>;

export const QuickLine = ({ ask, quick, answers, onOpen }: QuickLineProps): JSX.Element => {
  const { name, ask: question = name, why } = datumTexts[ask.setting];
  const row = quickRow(ask, quick, answers.answerTo(ask));
  // Another answer starts without what the one before added.
  const save = (value: string, until: string | null = null): void =>
    answers.answer(ask, { content: quickContent(value), until });
  return (
    <AnswerRow
      {...{ question, label: name, options: quick.options, value: row.value }}
      {...(row.state && { mark: <StatePill state={row.state} />, detail: why })}
      note={<Since {...{ row, onOpen }} />}
      end={row.state === "proposed" && <Confirm onClick={() => answers.confirm(ask)} />}
      onAnswer={save}
    >
      {row.after && (
        <QuickAfter
          key={String(row.until)}
          {...{ field: row.after, until: row.until }}
          onSave={(month) => save(row.value, month)}
        />
      )}
    </AnswerRow>
  );
};

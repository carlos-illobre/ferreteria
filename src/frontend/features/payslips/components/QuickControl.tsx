// RF-RS-67: the options of a datum that one tap answers: next to its name, or under it when they are long. One that only comes proposed is
// also confirmed here.
import type { JSX } from "preact";
import { Button, ChipGroup, Segmented } from "@modules/ui-kit/client/ui/index";
import { datumTexts } from "../datumTexts";
import type { QuickDatum } from "../quickDatum";
import type { AskedRow, QuickRow } from "../quickRow";
import styles from "../Payslips.module.css";

export interface QuickControlProps {
  ask: AskedRow;
  quick: QuickDatum;
  row: QuickRow;
  onPick: (value: string) => void;
  onConfirm: () => void;
}

export const QuickControl = ({ ask, quick, row, onPick, onConfirm }: QuickControlProps): JSX.Element => {
  const { name } = datumTexts[ask.setting];
  const group = { label: name, options: quick.options, value: row.value, onChange: onPick };
  return (
    <span class={styles.wrap}>
      {quick.isShort ? <Segmented {...group} /> : <ChipGroup {...group} />}
      {row.state === "proposed" && (
        <Button size="sm" icon="check" onClick={onConfirm}>
          Confirmar
        </Button>
      )}
    </span>
  );
};

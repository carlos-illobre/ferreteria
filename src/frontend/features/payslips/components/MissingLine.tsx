// RF-RS-61 RF-RS-62: a datum of the list: what it is, what comes proposed, what it is for and its button.
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button } from "@modules/ui-kit/client/ui/index";
import type { PendingRow } from "@shared/payslips/types";
import { datumTexts } from "../datumTexts";
import { earlierText } from "../earlierText";
import { StatePill } from "./StatePill";
import styles from "../Payslips.module.css";

export interface MissingLineProps {
  row: PendingRow;
  onConfirm: () => void;
  onOpen: () => void;
}

const Proposed = ({ onConfirm, onOpen }: Omit<MissingLineProps, "row">): JSX.Element => (
  <>
    <Button variant="soft" icon="check" onClick={onConfirm}>
      Confirmar
    </Button>
    <Button variant="plain" onClick={onOpen}>
      Actualizar
    </Button>
  </>
);

export const MissingLine = ({ row, onConfirm, onOpen }: MissingLineProps): JSX.Element => {
  const { name, ask = name, why, say } = datumTexts[row.setting];
  const isProposed = row.state === "proposed";
  return (
    <div class={styles.missing}>
      <span class={styles.two}>
        <span class={`${text.quiet} ${styles.wrap}`}>
          {ask}
          <StatePill state={row.state} />
        </span>
        {isProposed && <b>{say({ content: row.content, until: null })}</b>}
        <span class={text.quieter}>{earlierText(row) ?? why}</span>
      </span>
      <span class={styles.wrap}>
        {isProposed ? (
          <Proposed onConfirm={onConfirm} onOpen={onOpen} />
        ) : (
          <Button variant="soft" icon="pencil" onClick={onOpen}>
            Completar
          </Button>
        )}
      </span>
    </div>
  );
};

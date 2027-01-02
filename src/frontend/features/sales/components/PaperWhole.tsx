// CU-10 RF-VE-18: a price noted that looks like the one of the whole bag, to be checked, with a tap to take it so: what it takes from the stock is
// what it brings, and the money, the one noted.
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { Button, Pill } from "@modules/ui-kit/client/ui/index";
import type { Paper, PaperLine } from "../createPaper";
import { takeAsListed } from "../paperActions";
import { wholeOf } from "../wholeOf";
import styles from "./PaperNoted.module.css";

export interface PaperWholeProps {
  paper: Paper;
  saleId: number;
  line: PaperLine;
}

export const PaperWhole = ({ paper, saleId, line }: PaperWholeProps): JSX.Element | null => {
  const whole = wholeOf(line);
  if (!whole) return null;
  const all = `${formatDecimal(whole.content ?? 1)} ${whole.unit}`;
  return (
    <div class={styles.noted}>
      <Pill size="sm" tone="urgent">{`Parece el precio de los ${all}`}</Pill>
      <Button
        variant="plain"
        size="sm"
        icon="check"
        label={`Son ${all} cada uno: ${line.product}`}
        onClick={() => takeAsListed(paper, [saleId, line.id])}
      >
        {`Son ${all} cada uno`}
      </Button>
    </div>
  );
};

// CU-09
// A line at a manual price: it says so, offers going back to the calculated one and warns if far.
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Notice } from "@modules/ui-kit/client/ui/index";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { DeviationPill } from "./DeviationPill";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./LineSheet.module.css";

export const LineSheetManual = ({ line }: { line: SaleLine }): JSX.Element => {
  const sell = useSell();
  return (
    <>
      <Notice tone="info" icon="pen-line" isInline>
        Precio a mano: <b class={text.num}>{formatMoney(line.manualPrice ?? 0)}</b>, con IVA.{" "}
        <button type="button" class={styles.link} onClick={() => sell.backToCalculated(line)}>
          Volver al calculado
        </button>
      </Notice>
      {sell.deviationOf(line) !== 0 && (
        <div>
          <DeviationPill line={line} />
        </div>
      )}
    </>
  );
};

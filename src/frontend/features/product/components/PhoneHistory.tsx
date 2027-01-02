// CU-07 RF-LP-07
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Disclosure } from "@modules/ui-kit/client/ui/index";
import { useProductRecord } from "../useProductRecord";
import { HistoryBars } from "./HistoryBars";
import { listPriceName } from "./vatFacts";
import { HistorySpanSwitch, riseOf } from "./HistoryCard";
import hist from "./HistoryCard.module.css";
import styles from "./ProductPhone.module.css";

// RF-LP-07 on the phone: folded, its summary says how much it rose. Opened, it ends clear of the
// «Agregar a la venta» bar.
export const PhoneHistory = (): JSX.Element => {
  const record = useProductRecord();
  const span = record.span.value;
  const months = record.file.value.priceHistory.slice(-span);
  const rise = riseOf(months, span);
  return (
    <Disclosure
      summary="Historial"
      value={`${rise.verb} ${rise.percent} en ${rise.span}`}
      class={styles.histFold}
    >
      <div class={`${hist.hist} ${styles.hist}`}>
        <HistorySpanSwitch isBlock />
        <HistoryBars months={months} />
        <span class={text.quieter}>{listPriceName(record.file.value.product)}</span>
      </div>
    </Disclosure>
  );
};

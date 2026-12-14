// CU-07 RF-LP-07
import type { JSX } from "preact";
import { Disclosure } from "@lib/ui/index";
import { useProduct } from "../useProduct";
import { HistoryBars } from "./HistoryBars";
import { HistorySpanSwitch, riseOf } from "./HistoryCard";
import hist from "./HistoryCard.module.css";
import styles from "./ProductPhone.module.css";

// RF-LP-07 on the phone: folded, its summary says how much it rose.
export const PhoneHistory = (): JSX.Element => {
  const state = useProduct();
  const span = state.span.value;
  const months = state.file.value.priceHistory.slice(-span);
  const rise = riseOf(months, span);
  return (
    <Disclosure
      summary={
        <>
          Historial<span class={styles.sumVal}>{`${rise.verb} ${rise.percent} en ${rise.span}`}</span>
        </>
      }
    >
      <div class={`${hist.hist} ${styles.hist}`}>
        <HistorySpanSwitch />
        <HistoryBars months={months} />
        <span class={hist.quieter}>Precio de lista sin IVA</span>
      </div>
    </Disclosure>
  );
};

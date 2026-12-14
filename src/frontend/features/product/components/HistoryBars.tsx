// CU-07 RF-LP-07
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { formatThousands } from "@lib/format/formatThousands";
import type { MonthPrice } from "@shared/catalog/types";
import styles from "./HistoryCard.module.css";

export interface HistoryBarsProps {
  months: MonthPrice[];
}

// One bar per month, as tall as its price against the highest; they grow one after the other
// (docs/ux/maqueta product.html renderBars, fb.css .fb-bars). A year of bars is too narrow for the
// prices: it keeps the months and each price goes to the bar's tooltip.
export const HistoryBars = ({ months }: HistoryBarsProps): JSX.Element => {
  const max = Math.max(...months.map(({ price }) => price));
  return (
    <div key={months.length} class={`${styles.bars} ${months.length > 6 ? styles.dense : ""}`}>
      {months.map(({ month, price }, index) => (
        <div key={month} class={`${styles.col} ${index === months.length - 1 ? styles.isToday : ""}`}>
          <div
            class={styles.bar}
            data-tip={formatMoney(price)}
            style={{ height: `${Math.round((price / max) * 100)}%`, animationDelay: `${index * 70}ms` }}
          />
          <span class={styles.lbl}>
            {month}
            <br />
            <b class={styles.num}>{formatThousands(price)}</b>
          </span>
        </div>
      ))}
    </div>
  );
};

// CU-10 RF-VE-09 RF-VE-12
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Disclosure, GroupHead } from "@lib/ui/index";
import { expectedTotal, expectedWith } from "@shared/sales/cashTotals";
import { countedMethods } from "@shared/sales/types";
import { useChange } from "../useChange";
import { useSales } from "../useSales";
import { HourBars } from "./HourBars";
import { MethodPill } from "./MethodPill";
import text from "./salesText.module.css";
import styles from "./SalesPhone.module.css";

const methods = [...countedMethods, "account" as const];

// What should be in each payment method and the sales by hour, folded (sales.html phoneMore); and,
// as on the computer, what the cash register should hold in all.
export const PhoneMore = (): JSX.Element => {
  const { sales, busiest } = useSales().day.value;
  const change = useChange();
  return (
    <Disclosure summary="Por medio y por hora">
      <div class={styles.more}>
        <div class={styles.byMethod}>
          <div class={styles.line}>
            <span class={`${styles.grow} ${text.quiet}`}>Tendría que haber</span>
            <span class={`${text.row} ${text.num}`}>{formatMoney(expectedTotal(sales, change))}</span>
          </div>
          {methods.map((method) => (
            <div key={method} class={styles.line}>
              <span class={styles.grow}>
                <MethodPill method={method} />
              </span>
              <span class={`${text.row} ${text.num}`}>
                {formatMoney(expectedWith(sales, method, change))}
              </span>
            </div>
          ))}
        </div>
        <span class={text.quieter}>El efectivo incluye el cambio del inicio.</span>
        <GroupHead class={styles.hoursHead}>{`Por hora · más movimiento de ${busiest}`}</GroupHead>
        <HourBars />
      </div>
    </Disclosure>
  );
};

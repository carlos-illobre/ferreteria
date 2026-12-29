// CU-10 RF-VE-09 RF-VE-12
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Disclosure, GroupHead, Stack } from "@modules/ui-kit/client/ui/index";
import { expectedTotal, expectedWith, soldWith } from "@shared/sales/cashTotals";
import { countedMethods } from "@shared/sales/types";
import { useChange } from "../useChange";
import { useSales } from "../useSales";
import { CashNotes } from "./CashNotes";
import { HourBars } from "./HourBars";
import { MethodPill } from "./MethodPill";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SalesPhone.module.css";

const methods = [...countedMethods, "account" as const];

// What should be in each payment method and the sales by hour, folded; and,
// as on the computer, what the cash register should hold in all.
export const PhoneMore = (): JSX.Element => {
  const day = useSales().day.value;
  const change = useChange();
  return (
    <Disclosure summary="Por medio y por hora">
      <Stack>
        <Stack gap="s2">
          <div class={styles.line}>
            <span class={`${text.grow} ${text.quiet}`}>Tendría que haber</span>
            <span class={`${text.row} ${text.num}`}>{formatMoney(expectedTotal(day, change))}</span>
          </div>
          {methods.map((method) => (
            <div key={method} class={styles.line}>
              <span class={text.grow}>
                <MethodPill method={method} />
              </span>
              <span class={`${text.row} ${text.num}`}>
                {formatMoney(
                  method === "account" ? soldWith(day.sales, method) : expectedWith(day, method, change),
                )}
              </span>
            </div>
          ))}
        </Stack>
        <span class={text.quieter}>El efectivo incluye el cambio del inicio.</span>
        <CashNotes />
        <GroupHead isFlush>{`Por hora · más movimiento de ${day.busiest}`}</GroupHead>
        <HourBars />
      </Stack>
    </Disclosure>
  );
};

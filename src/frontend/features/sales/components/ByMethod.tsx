// CU-10 RF-VE-09
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Help, Meter } from "@modules/ui-kit/client/ui/index";
import { expectedWith, soldWith } from "@shared/sales/cashTotals";
import { countedMethods } from "@shared/sales/types";
import { useChange } from "../useChange";
import { useSales } from "../useSales";
import { MethodPill } from "./MethodPill";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ByMethod.module.css";

const AccountHelp = (): JSX.Element => (
  <Help title="Cuenta corriente">
    <p>
      La <b>cuenta corriente</b> no entra a la caja: es lo que los clientes se llevaron y van a pagar después.
      Lo que pagan entra el día que lo pagan.
    </p>
    <p>
      Se ve en <b>Clientes</b>.
    </p>
  </Help>
);

// What should be in each payment method, with a bar against the biggest; the customer account apart,
// because it is owed, not charged.
export const ByMethod = (): JSX.Element => {
  const day = useSales().day.value;
  const change = useChange();
  const most = Math.max(...countedMethods.map((method) => expectedWith(day, method, change)), 1);
  return (
    <div class={styles.byMethod}>
      {countedMethods.map((method) => {
        const value = expectedWith(day, method, change);
        return (
          <div key={method}>
            <div class={styles.line}>
              <span class={text.grow}>
                <MethodPill method={method} />
              </span>
              <span class={`${text.row} ${text.num}`}>{formatMoney(value)}</span>
            </div>
            <Meter class={styles.meter} value={Math.round((100 * value) / most)} />
          </div>
        );
      })}
      <div class={styles.line}>
        <span class={text.grow}>
          <MethodPill method="account" /> <AccountHelp />
        </span>
        <span class={`${text.quiet} ${text.num}`}>{formatMoney(soldWith(day.sales, "account"))}</span>
      </div>
    </div>
  );
};

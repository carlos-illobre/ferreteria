// CU-10 RF-VE-09
import { Fragment, type JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { GroupHead, Input } from "@modules/ui-kit/client/ui/index";
import { countedMethods } from "@shared/sales/types";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import type { CashCount } from "../useCashCount";
import { MethodPill } from "./MethodPill";
import { textLimits } from "@shared/bounds/textLimits";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./CountGrid.module.css";

// Each payment method, what is expected in it and what was counted.
export const CountGrid = ({ count }: { count: CashCount }): JSX.Element => (
  <div class={styles.cnt}>
    <GroupHead isFlush>Medio</GroupHead>
    <GroupHead isFlush class={styles.r}>
      Esperado
    </GroupHead>
    <GroupHead isFlush>Contado</GroupHead>
    {countedMethods.map((method) => (
      <Fragment key={method}>
        <span>
          <MethodPill method={method} />
        </span>
        <span class={`${text.num} ${text.quiet} ${styles.r}`}>{formatMoney(count.expected[method])}</span>
        <Input
          value={count.counted[method]}
          label={`Contado en ${paymentLook[method].name}`}
          maxLength={textLimits.number}
          affix="$"
          isNumeric
          inputMode="numeric"
          onInput={(value) => count.setCounted(method, value)}
        />
      </Fragment>
    ))}
  </div>
);

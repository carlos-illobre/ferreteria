// CU-10 RF-VE-09
import { Fragment, type JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { GroupHead, Input } from "@lib/ui/index";
import { countedMethods } from "@shared/sales/types";
import { methodNames } from "../methodNames";
import type { Count } from "../useCount";
import { MethodPill } from "./MethodPill";
import text from "./salesText.module.css";
import styles from "./CountGrid.module.css";

// Each payment method, what is expected in it and what was counted (sales.html closeBox .cnt).
export const CountGrid = ({ count }: { count: Count }): JSX.Element => (
  <div class={styles.cnt}>
    <GroupHead class={styles.head}>Medio</GroupHead>
    <GroupHead class={`${styles.head} ${styles.r}`}>Esperado</GroupHead>
    <GroupHead class={styles.head}>Contado</GroupHead>
    {countedMethods.map((method) => (
      <Fragment key={method}>
        <span>
          <MethodPill method={method} />
        </span>
        <span class={`${text.num} ${text.quiet} ${styles.r}`}>{formatMoney(count.expected[method])}</span>
        <Input
          value={count.counted[method]}
          label={`Contado en ${methodNames[method]}`}
          affix="$"
          isNumeric
          inputMode="numeric"
          onInput={(value) => count.setCounted(method, value)}
        />
      </Fragment>
    ))}
  </div>
);

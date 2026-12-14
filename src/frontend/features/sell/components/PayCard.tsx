import type { JSX } from "preact";
import { useEntersByTransition } from "@lib/motion/useEntersByTransition";
import { Amount, useFlash } from "@lib/ui/index";
import { useSell } from "../useSell";
import { ChargeButton } from "./ChargeButton";
import { CustomerBox } from "./CustomerBox";
import { InvoiceGroup } from "./InvoiceGroup";
import { PaymentGroup } from "./PaymentGroup";
import { TotalWhy } from "./TotalWhy";
import { useMoreFade } from "./useMoreFade";
import text from "./sellText.module.css";
import styles from "./PayCard.module.css";

// The total, how it comes out, the invoice and the customer scroll; how to pay and «Cobrar» stay in sight.
export const PayCard = (): JSX.Element => {
  const sell = useSell();
  const body = useMoreFade<HTMLDivElement>(styles.isMore ?? "");
  const total = useFlash<HTMLSpanElement>(sell.total.value);
  // Grown from «Venta cobrada» by the transition (type «charge»), it skips its own pop.
  const isMorphed = useEntersByTransition("charge");
  return (
    <aside class={`${styles.card} ${isMorphed ? styles.isMorphed : ""}`}>
      <div ref={body} class={styles.body}>
        <div class={styles.hero}>
          <span class={styles.label}>Total</span>
          <span ref={total} class={`${styles.total} ${text.num}`} data-keep>
            <Amount value={sell.total.value} />
          </span>
        </div>
        <TotalWhy hasTotal={false} />
        <InvoiceGroup />
        <div class={styles.group}>
          <span class={text.groupHead}>Cliente</span>
          <CustomerBox />
        </div>
      </div>
      <div class={styles.foot}>
        <PaymentGroup />
        <ChargeButton />
      </div>
    </aside>
  );
};

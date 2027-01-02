// CU-09
// «1 un. × $ 15.388 c/u»: quantity by unit price; the amount is the exact product, shown to the peso.
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { StepRow, useFlash } from "@modules/ui-kit/client/ui/index";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { OldPrice } from "./OldPrice";
import styles from "./TotalWhy.module.css";

export interface WhyLineProps {
  line: SaleLine;
}

export const WhyLine = ({ line }: WhyLineProps): JSX.Element => {
  const sell = useSell();
  const product = sell.productOf(line);
  const price = sell.unitPrice(line);
  const each =
    price === null
      ? "sin precio"
      : `${formatMoney(price)} c/u${line.manualPrice === null ? "" : " (a mano)"}`;
  const times = `${formatDecimal(line.quantity)} ${unitLabel(product)} × `;
  const quantity = times + each;
  const flash = useFlash<HTMLSpanElement>(quantity, "right");
  return (
    <StepRow
      class={`${styles.step} ${styles.line} ${price === null ? styles.isMissing : ""}`}
      label={
        <>
          <span class={styles.name}>{product.name}</span>
          <span ref={flash} class={styles.quantity}>
            {times}
            <OldPrice value={sell.oldPrices.value[line.productId]} class={styles.oldEach} />
            {each}
          </span>
        </>
      }
      amount={price === null ? "—" : formatMoney(price * line.quantity)}
      isPublic
      tip="Ver cómo sale su precio"
      onClick={() => (sell.detailId.value = product.id)}
    />
  );
};

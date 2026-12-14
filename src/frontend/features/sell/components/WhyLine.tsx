import type { JSX } from "preact";
import { formatDecimal } from "@lib/format/formatDecimal";
import { formatMoney } from "@lib/format/formatMoney";
import { StepRow, useFlash } from "@lib/ui/index";
import { detailMorph } from "@domain/ProductDetail/detailMorph";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import styles from "./TotalWhy.module.css";

export interface WhyLineProps {
  line: SaleLine;
}

// «1 un. × $ 15.388»: quantity by unit price; the amount is the exact product, shown to the peso.
export const WhyLine = ({ line }: WhyLineProps): JSX.Element => {
  const sell = useSell();
  const product = sell.productOf(line);
  const price = sell.unitPrice(line);
  const each =
    price === null ? "sin precio" : `${formatMoney(price)}${line.manualPrice === null ? "" : " (a mano)"}`;
  const quantity = `${formatDecimal(line.quantity)} ${unitLabel(product)} × ${each}`;
  const flash = useFlash<HTMLSpanElement>(quantity, "right");
  return (
    <StepRow
      class={`${styles.step} ${styles.line} ${price === null ? styles.isMissing : ""}`}
      label={
        <>
          <span class={styles.name}>{product.name}</span>
          <span ref={flash} class={styles.quantity}>
            {quantity}
          </span>
        </>
      }
      amount={price === null ? "—" : formatMoney(price * line.quantity)}
      isPublic
      tip="Ver cómo sale su precio"
      onClick={() => detailMorph.open(null, () => (sell.detailId.value = product.id))}
    />
  );
};

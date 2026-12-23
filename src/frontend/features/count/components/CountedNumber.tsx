// CU-11 RF-IN-04 RF-VE-07
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { useFlash } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { Product } from "@shared/sell/types";
import { useCount } from "../useCount";
import styles from "./Pad.module.css";

const stepText = (product: Product | null, step: number | null): string =>
  product && step !== null
    ? `Se vende de a ${formatDecimal(step)} ${unitLabel(product)}: se aceptan decimales`
    : "";

// How many were counted, big, as typed; what is sold by fractions says that it takes decimals.
export const CountedNumber = (): JSX.Element => {
  const count = useCount();
  const product = count.product.value;
  const typed = count.typed.value || "0";
  // Each key flashes the number (T6).
  const flash = useFlash<HTMLSpanElement>(typed, "center");
  return (
    <div class={styles.counted}>
      <span ref={flash} class={styles.n}>
        {typed}
        <span class={styles.u}>{product ? unitLabel(product) : "un."}</span>
      </span>
      <span class={`${text.quieter} ${styles.step}`}>{stepText(product, count.step.value)}</span>
    </div>
  );
};

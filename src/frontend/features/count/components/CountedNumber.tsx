// CU-11 RF-IN-04 RF-VE-07
import type { JSX } from "preact";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { Icon, useFlash } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { unitLabel } from "@domain/StockLabel/unitLabel";
import type { Product } from "@shared/sell/types";
import { useCount } from "../useCount";
import styles from "./Pad.module.css";

const stepText = (product: Product | null, step: number | null): string =>
  product && step !== null
    ? `Se vende de a ${formatDecimal(step)} ${unitLabel(product)}: se aceptan decimales`
    : "";

// Under the number: that it is saved, or how it is counted.
const Under = (): JSX.Element => {
  const count = useCount();
  if (!count.isPadSaved.value) return <>{stepText(count.product.value, count.step.value)}</>;
  return (
    <>
      <Icon name="check" size="s" /> Guardado
    </>
  );
};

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
      <span class={`${text.quieter} ${styles.step}`}>
        <Under />
      </span>
    </div>
  );
};

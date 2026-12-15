import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Icon, useFlash } from "@lib/ui/index";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import text from "@lib/theme/text.module.css";
import styles from "./LinePrice.module.css";

export interface LinePriceProps {
  line: SaleLine;
}

const toneOf = (line: SaleLine, price: number | null): string => {
  if (line.manualPrice !== null) return styles.manual ?? "";
  return (price === null ? styles.missing : styles.quiet) ?? "";
};

// The unit price, always editable by hand (RF-PR-05), and the cost with VAT under it to check it.
export const LinePrice = ({ line }: LinePriceProps): JSX.Element => {
  const sell = useSell();
  const price = sell.unitPrice(line);
  const shown = price === null ? "Sin precio" : formatMoney(price);
  const flash = useFlash<HTMLButtonElement>(shown, "right");
  return (
    <>
      <button
        ref={flash}
        type="button"
        class={`${styles.edit} ${toneOf(line, price)}`}
        data-keep
        data-tip="Cambiar el precio a mano"
        onClick={() => (sell.manualLineId.value = line.productId)}
      >
        {shown}
        <Icon name="pencil" size="s" class={styles.pencil} />
      </button>
      <span
        class={`${styles.cost} ${text.quieter} ${text.num}`}
        data-tip="Costo con IVA, para verificar el cálculo"
      >
        {`Costo ${formatMoney(sell.costOf(line))}`}
      </span>
    </>
  );
};

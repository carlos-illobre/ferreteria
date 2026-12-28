// CU-09
// The unit price, always editable by hand (RF-PR-05), and the cost with VAT under it to check it.
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Icon, useFlash } from "@modules/ui-kit/client/ui/index";
import type { SaleLine } from "@shared/sell/types";
import { useSell } from "../useSell";
import { OldPrice } from "./OldPrice";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./LinePrice.module.css";

export interface LinePriceProps {
  line: SaleLine;
}

const toneOf = (line: SaleLine, price: number | null, isNew: boolean): string | undefined => {
  if (line.manualPrice !== null) return styles.manual;
  if (isNew) return styles.isNew;
  return price === null ? styles.missing : styles.quiet;
};

export const LinePrice = ({ line }: LinePriceProps): JSX.Element => {
  const sell = useSell();
  const price = sell.unitPrice(line);
  const shown = price === null ? "Sin precio" : formatMoney(price);
  const flash = useFlash<HTMLButtonElement>(shown, "right");
  const old = sell.oldPrices.value[line.productId];
  return (
    <>
      <OldPrice value={old} class={styles.old} />
      <button
        ref={flash}
        type="button"
        class={`${styles.edit} ${toneOf(line, price, old !== undefined) ?? ""}`}
        data-keep
        data-tip="Cambiar el precio a mano"
        data-shortcut="sell.manualPrice"
        data-letter="beside"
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

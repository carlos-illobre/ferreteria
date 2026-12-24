// CU-11 RF-IN-10
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { countText } from "@modules/es-ar/shared/countText";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { Meter } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { useCount } from "../useCount";
import styles from "./CountPhone.module.css";

// RF-IN-10 in two lines over the card: the bar, and how many products and their value.
export const PhoneProgress = (): JSX.Element => {
  const { percent, counted, value } = useCount().data.progress;
  return (
    <>
      <div class={styles.prog}>
        <span class={text.quieter}>Inventario</span>
        <Meter value={percent} class={styles.meter} label="Avance del inventario" />
        <span class={`${text.row} ${text.num}`} data-keep>
          {formatPercent(percent, { isTight: true })}
        </span>
      </div>
      <span class={`${text.quieter} ${styles.sub}`}>
        {`${countText(counted, "producto contado", { many: "productos contados", hasThousands: true })} · `}
        <span class={text.num}>{formatMoney(value)}</span>
      </span>
    </>
  );
};

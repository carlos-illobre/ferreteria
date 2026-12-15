// CU-11 RF-IN-10
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { formatThousands } from "@lib/format/formatThousands";
import { Meter } from "@lib/ui/index";
import { useCount } from "../useCount";
import text from "./countText.module.css";
import styles from "./CountPhone.module.css";

// RF-IN-10 in two lines over the card: the bar, and how many products and their value.
export const PhoneProgress = (): JSX.Element => {
  const { percent, counted, value } = useCount().data.progress;
  return (
    <>
      <div class={styles.prog}>
        <span class={text.quieter}>Inventario</span>
        <Meter value={percent} class={styles.meter} label="Avance del inventario" />
        <span class={`${text.row} ${text.num}`} data-keep>{`${percent}%`}</span>
      </div>
      <span class={`${text.quieter} ${styles.sub}`}>
        {`${formatThousands(counted)} productos contados · `}
        <span class={text.num}>{formatMoney(value)}</span>
      </span>
    </>
  );
};

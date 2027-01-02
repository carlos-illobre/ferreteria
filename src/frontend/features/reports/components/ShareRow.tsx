// CU-16 RF-RE-02
import type { ComponentChildren, JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Meter } from "@modules/ui-kit/client/ui/index";
import styles from "./BusinessPanel.module.css";

export interface ShareRowProps {
  name: ComponentChildren;
  amount: number;
  // Of the period's sales, 0 to 1.
  share: number;
  // How much of the meter the share fills (a payment method is a small part: it is drawn bigger).
  scale: number;
}

// What a part of the period's sales adds up to, and how big it is.
export const ShareRow = ({ name, amount, share, scale }: ShareRowProps): JSX.Element => (
  <div class={styles.row}>
    {name}
    <Meter value={Math.min(100, Math.round(share * scale))} class={styles.meter} />
    <b class={text.num}>{formatMoney(amount)}</b>
  </div>
);

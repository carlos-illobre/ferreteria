// CU-15 RF-RE-03
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Pill, Tile } from "@modules/ui-kit/client/ui/index";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { isPaid, type BoardCost } from "../boardCost";
import styles from "./CostCard.module.css";

// A card of the board: a cost to confirm (last month's amount) or one paid, with its category and,
// when it was read from one, its receipt.
export const CostCard = ({ cost }: { cost: BoardCost }): JSX.Element => (
  <>
    <div class={styles.r1}>
      <Tile icon={cost.icon} tone="muted" />
      <span class={styles.grow}>
        <span class={text.row}>{cost.name}</span>
        <span class={text.quieter}>
          {isPaid(cost) ? `Se pagó el ${dayMonth(cost.paidOn)}` : "Se repite · como el mes pasado"}
        </span>
      </span>
      <span class={styles.amt}>{formatMoney(cost.amount)}</span>
    </div>
    <div class={styles.meta}>
      <Pill tone="outline" class={styles.pill}>
        {cost.category}
      </Pill>
      {isPaid(cost) && cost.receiptName && (
        <Pill icon="paperclip" class={styles.pill}>
          Comprobante
        </Pill>
      )}
    </div>
  </>
);

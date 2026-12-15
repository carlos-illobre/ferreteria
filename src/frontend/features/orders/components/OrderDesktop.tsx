// CU-12 RF-CO-05 RF-LP-16 RF-IN-07
import type { JSX } from "preact";
import { useOrder } from "../useOrder";
import { OrderFind } from "./OrderFind";
import { OrderLinesTable } from "./OrderLinesTable";
import { OrderSide } from "./OrderSide";
import { SuggestBar } from "./SuggestBar";
import styles from "./OrderDesktop.module.css";

// The lines on the left, with the search and the suggested products over them while it is a draft; on
// the right, the discount, the day it arrives, the totals and what comes next.
export const OrderDesktop = (): JSX.Element => {
  const isDraft = useOrder().isDraft.value;
  return (
    <div class={styles.order}>
      <div class={`${styles.left} ${isDraft ? "" : styles.isRead}`}>
        {isDraft && <OrderFind />}
        {isDraft && <SuggestBar />}
        <OrderLinesTable />
      </div>
      <OrderSide />
    </div>
  );
};

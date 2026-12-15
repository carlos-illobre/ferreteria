// CU-12 CU-13 RF-CO-01 RF-CO-06
import type { JSX } from "preact";
import { isAwaited } from "../orderLook";
import { useOrder } from "../useOrder";
import { OrderNotice } from "./OrderNotice";
import { ReceiveButton } from "./ReceiveButton";
import { SendButton } from "./SendButton";
import text from "./ordersText.module.css";
import styles from "./OrderSide.module.css";

// What comes next: send it, receive it, or just where it is (docs/ux/maqueta order.html #foot).
const Send = ({ supplier }: { supplier: string }): JSX.Element => (
  <>
    <SendButton />
    <span
      class={`${text.quieter} ${styles.hint}`}
    >{`Mandáselo a ${supplier} como siempre y después marcalo acá`}</span>
  </>
);

export const OrderFoot = (): JSX.Element => {
  const { status, supplier } = useOrder().order.value;
  return (
    <div class={styles.foot}>
      <OrderNotice />
      {isAwaited(status) && <ReceiveButton hasIcon />}
      {status === "draft" && <Send supplier={supplier} />}
    </div>
  );
};

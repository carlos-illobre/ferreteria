// CU-12 CU-13 RF-CO-01 RF-CO-06
import type { JSX } from "preact";
import { isAwaited } from "../orderLook";
import { useOrder } from "../useOrder";
import { OrderNotice } from "./OrderNotice";
import { ReceiveButton } from "./ReceiveButton";
import { SendButton } from "./SendButton";

// What comes next: send it, receive it, or just where it is (docs/ux/maqueta order.html #foot); a
// draft's hint under it is the card's.
export const OrderFoot = (): JSX.Element => {
  const { status } = useOrder().order.value;
  return (
    <>
      <OrderNotice />
      {isAwaited(status) && <ReceiveButton hasIcon />}
      {status === "draft" && <SendButton />}
    </>
  );
};

// CU-12 RF-CO-01
import type { JSX } from "preact";
import { Button, useAfterDelay } from "@modules/ui-kit/client/ui/index";
import { useOrder } from "../useOrder";

// RF-CO-01: marking it as sent is an internal record; an empty order cannot be sent.
export const SendButton = (): JSX.Element => {
  const order = useOrder();
  return (
    <Button
      variant="primary"
      size="lg"
      icon="send"
      isBlock
      data-shortcut="order.main"
      isBusy={useAfterDelay(order.isSending.value)}
      offWhy={order.order.value.lines.length ? null : "El pedido no tiene productos."}
      onClick={order.markSent}
    >
      Marcar como enviado
    </Button>
  );
};

// CU-12 RF-CO-01
import type { JSX } from "preact";
import { Button, Icon, useAfterDelay } from "@lib/ui/index";
import { useOrder } from "../useOrder";

// RF-CO-01: marking it as sent is an internal record; an empty order cannot be sent.
export const SendButton = (): JSX.Element => {
  const order = useOrder();
  return (
    <Button
      variant="primary"
      size="lg"
      isBlock
      isBusy={useAfterDelay(order.isSending.value)}
      isDisabled={!order.order.value.lines.length}
      onClick={order.markSent}
    >
      <Icon name="send" />
      Marcar como enviado
    </Button>
  );
};

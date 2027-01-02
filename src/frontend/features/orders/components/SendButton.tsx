// CU-12 RF-CO-01
import type { JSX } from "preact";
import { Button, useAfterDelay } from "@modules/ui-kit/client/ui/index";
import type { OrderStore } from "../OrderContext";
import { useOrder } from "../useOrder";

const offWhyOf = ({ order, unread }: OrderStore): string | null => {
  if (!order.value.lines.length) return "El pedido no tiene productos.";
  return unread.value.size ? "Hay un descuento que no se entiende." : null;
};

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
      offWhy={offWhyOf(order)}
      onClick={order.markSent}
    >
      Marcar como enviado
    </Button>
  );
};

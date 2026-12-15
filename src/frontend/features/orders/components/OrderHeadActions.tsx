// CU-12 RF-CO-06
import type { JSX } from "preact";
import { HeadActions } from "@lib/ui/index";
import { isAwaited } from "../orderLook";
import { useOrder } from "../useOrder";

// «Cancelar el pedido» in the header, only while it is awaited or a draft (docs/ux/maqueta order.html
// data-dots-item; no «…» menu: docs/ux/lineamientos.md).
export const OrderHeadActions = (): JSX.Element | null => {
  const order = useOrder();
  const { status } = order.order.value;
  if (!isAwaited(status) && status !== "draft") return null;
  return (
    <HeadActions
      actions={[{ label: "Cancelar el pedido", icon: "circle-x", onClick: order.cancel }]}
      helpTitle="Qué hace"
      helpLabel="Qué hace cancelar el pedido"
      helpWidth={300}
      help="El pedido deja de esperarse. Se puede deshacer."
    />
  );
};

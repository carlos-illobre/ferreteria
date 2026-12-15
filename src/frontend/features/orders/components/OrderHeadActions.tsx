// CU-12 RF-CO-06
import type { JSX } from "preact";
import { Button, Fill, Help, Icon, useViewport } from "@lib/ui/index";
import { isAwaited } from "../orderLook";
import { useOrder } from "../useOrder";
import styles from "./OrderHeadActions.module.css";

// «Cancelar el pedido» in the header, only while it is awaited (docs/ux/maqueta order.html data-dots-item;
// no «…» menu: docs/ux/lineamientos.md): with its «?» on the computer, in the row under the title on the phone.
const CancelButton = ({ isPhone }: { isPhone: boolean }): JSX.Element => (
  <Button
    variant={isPhone ? "soft" : "plain"}
    size="sm"
    class={isPhone ? styles.phone : styles.more}
    onClick={useOrder().cancel}
  >
    <Icon name="circle-x" size="s" />
    Cancelar el pedido
  </Button>
);

export const OrderHeadActions = (): JSX.Element | null => {
  const { status } = useOrder().order.value;
  const isPhone = useViewport().isPhone.value;
  if (!isAwaited(status) && status !== "draft") return null;
  return (
    <Fill name="head-more">
      <CancelButton isPhone={isPhone} />
      {!isPhone && (
        <Help title="Qué hace" label="Qué hace cancelar el pedido">
          El pedido deja de esperarse. Se puede deshacer.
        </Help>
      )}
    </Fill>
  );
};

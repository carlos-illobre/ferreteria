// CU-07 CU-08 RF-IN-06 RF-IN-07 RF-LP-15
import type { JSX } from "preact";
import { Button, Fill, Help, Icon, useViewport } from "@lib/ui/index";
import { addToOrder } from "@domain/OrderAdd/addToOrder";
import { useProduct } from "../useProduct";
import styles from "./HeadActions.module.css";

interface ActionProps {
  variant: "soft" | "plain";
  size: "sm" | "md";
  class?: string | undefined;
}

const ToOrderButton = (props: ActionProps): JSX.Element => {
  const { file } = useProduct();
  return (
    <Button {...props} onClick={() => addToOrder({ product: file.value.product, isNamed: false })}>
      <Icon name="clipboard-plus" size="s" />
      Agregar a un pedido
    </Button>
  );
};

const PlaceButton = (props: ActionProps): JSX.Element => {
  const product = useProduct();
  return (
    <Button {...props} onClick={() => (product.isPlacing.value = true)}>
      <Icon name="map-pin" size="s" />
      Editar ubicación y mínimo
    </Button>
  );
};

const MoreHelp = (): JSX.Element => (
  <Help title="Qué hace cada una" width={360} label="Qué hace cada acción">
    <p>
      <b>Agregar a un pedido.</b> Lo suma al pedido en borrador de su proveedor.
    </p>
    <p>
      <b>Editar ubicación y mínimo.</b> Dónde está en el local y debajo de cuántas unidades avisa que hay que
      pedirlo.
    </p>
  </Help>
);

// The screen's actions in the header (no «…» menu, docs/ux/lineamientos.md; kit/frame.js
// data-dots-item): on the computer the order one is a button and the other goes next to the title,
// with a «?» that says what each does; on the phone, both in a row under the title.
export const HeadActions = (): JSX.Element => {
  if (useViewport().isPhone.value)
    return (
      <Fill name="head-more">
        <ToOrderButton variant="soft" size="sm" class={styles.phone} />
        <PlaceButton variant="soft" size="sm" class={styles.phone} />
      </Fill>
    );
  return (
    <>
      <Fill name="head-more">
        <PlaceButton variant="plain" size="sm" class={styles.more} />
        <MoreHelp />
      </Fill>
      <Fill name="head-actions">
        <ToOrderButton variant="soft" size="md" />
      </Fill>
    </>
  );
};

// CU-12 RF-IN-07
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { Button, Chip, Help, Icon, useViewport } from "@modules/ui-kit/client/ui/index";
import type { SuggestedProduct } from "@shared/orders/types";
import { useOrder } from "../useOrder";
import styles from "./SuggestBar.module.css";

const missingText = ({ name, missing, unit }: SuggestedProduct): string =>
  `${name} · faltan ${missing}${unit ? ` ${unit}` : ""}`;

const Chips = (): JSX.Element => {
  const order = useOrder();
  return (
    <div class={styles.chips}>
      {order.suggestions.value.map((product) => (
        <Chip key={product.name} isAction onClick={() => order.addSuggested(product)}>
          <Icon name="plus" size="s" />
          {missingText(product)}
        </Chip>
      ))}
    </div>
  );
};

// RF-IN-07: the supplier's products under their minimum, one tap each or all at once; the phone says
// how many and adds them all.
const PhoneBar = (): JSX.Element => {
  const order = useOrder();
  return (
    <div class={styles.bar}>
      <Icon name="lightbulb" />
      <span class={styles.count}>{`${countText(order.suggestions.value.length, "sugerido")} por stock`}</span>
      <Button variant="soft" size="sm" onClick={order.addAllSuggested}>
        Sumar
      </Button>
    </div>
  );
};

export const SuggestBar = (): JSX.Element | null => {
  const order = useOrder();
  const isPhone = useViewport().isPhone.value;
  if (!order.suggestions.value.length) return null;
  if (isPhone) return <PhoneBar />;
  return (
    <div class={`${styles.bar} ${styles.pop}`}>
      <Icon name="lightbulb" class={styles.bulb} />
      <Chips />
      <Button variant="soft" size="sm" data-shortcut="order.addSuggested" onClick={order.addAllSuggested}>
        Sumar todos
      </Button>
      <Help title="Sugeridos">
        Productos de {order.order.value.supplier} que están por debajo de su stock mínimo. Tocá uno para
        sumarlo con la cantidad que falta.
      </Help>
    </div>
  );
};

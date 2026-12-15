// CU-12 RF-IN-07
import type { JSX } from "preact";
import { Button, Count, Help, Icon } from "@lib/ui/index";
import { useOrders } from "../useOrders";
import { SuggestionGroup } from "./SuggestionGroup";
import text from "./ordersText.module.css";
import styles from "./ToOrderCard.module.css";

// «Para pedir»: the products under their minimum by supplier, and the button to start an order
// (docs/ux/maqueta orders.html aside.sug).
export const ToOrderCard = (): JSX.Element => {
  const orders = useOrders();
  const groups = orders.suggestions.value;
  const count = groups.reduce((sum, { products }) => sum + products.length, 0);
  return (
    <aside class={styles.card}>
      <div class={styles.head}>
        <h2 class={`${text.section} ${styles.title}`}>Para pedir</h2>
        <Count value={count} isStrong />
        <Help title="Sugeridos para pedir">
          Los productos que bajaron de su stock mínimo, agrupados por proveedor. «Armar» abre el pedido de ese
          proveedor con esos productos ya sumados; después lo revisás.
        </Help>
      </div>
      <div class={styles.body}>
        {groups.map((group) => (
          <SuggestionGroup key={group.supplier} group={group} />
        ))}
      </div>
      <div class={styles.foot}>
        <Button
          variant="primary"
          size="lg"
          isBlock
          onClick={(event) => (orders.pickerAnchor.value = event.currentTarget as HTMLElement)}
        >
          <Icon name="clipboard-plus" />
          Hacer un pedido
        </Button>
      </div>
    </aside>
  );
};

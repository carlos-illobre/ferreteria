// CU-12 RF-IN-07
import type { JSX } from "preact";
import text from "@lib/theme/text.module.css";
import { Button, Card, CardBody, Count, Help } from "@lib/ui/index";
import { sumBy } from "@shared/arrays/sumBy";
import { useOrders } from "../useOrders";
import { SuggestionGroup } from "./SuggestionGroup";
import styles from "./ToOrderCard.module.css";

// «Para pedir»: the products under their minimum by supplier, and the button to start an order
// (docs/ux/maqueta orders.html aside.sug).
export const ToOrderCard = (): JSX.Element => {
  const orders = useOrders();
  const groups = orders.suggestions.value;
  const head = (
    <>
      <h2 class={`${text.section} ${styles.title}`}>Para pedir</h2>
      <Count value={sumBy(groups, ({ products }) => products.length)} isStrong />
      <Help title="Sugeridos para pedir">
        Los productos que bajaron de su stock mínimo, agrupados por proveedor. «Armar» abre el pedido de ese
        proveedor con esos productos ya sumados; después lo revisás.
      </Help>
    </>
  );
  return (
    <Card tag="aside" head={head} isHeadTight isFill isPop>
      <CardBody isScroll>
        {groups.map((group) => (
          <SuggestionGroup key={group.supplier} group={group} />
        ))}
      </CardBody>
      <div class={styles.foot}>
        <Button
          variant="primary"
          size="lg"
          icon="clipboard-plus"
          isBlock
          onClick={(event) => (orders.pickerAnchor.value = event.currentTarget as HTMLElement)}
        >
          Hacer un pedido
        </Button>
      </div>
    </Card>
  );
};

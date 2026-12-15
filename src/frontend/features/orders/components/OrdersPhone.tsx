// CU-12 RF-CO-01 RF-CO-06 RF-IN-07
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { ActionBar, Button, Card, CardBody, Disclosure, Hero } from "@lib/ui/index";
import { useOrders } from "../useOrders";
import { OrdersBoard } from "./OrdersBoard";
import { OrdersFilterPills } from "./OrdersFilterPills";
import { PhoneOrderList } from "./PhoneOrderList";
import { SuggestionGroup } from "./SuggestionGroup";
import pills from "./ordersPills.module.css";
import styles from "./OrdersPhone.module.css";

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

const Summary = (): JSX.Element => {
  const { late, onTheWay, drafts, toReceive } = useOrders().summary.value;
  const note = `${onTheWay} en camino · ${plural(late, "atrasado", "atrasados")} · ${plural(drafts, "borrador", "borradores")}`;
  return (
    <Card>
      <CardBody>
        <Hero label="Por recibir" note={note}>
          {formatMoney(toReceive)}
        </Hero>
      </CardBody>
    </Card>
  );
};

const ToOrder = (): JSX.Element => {
  const groups = useOrders().suggestions.value;
  const count = groups.reduce((sum, { products }) => sum + products.length, 0);
  return (
    <Disclosure summary="Para pedir" value={plural(count, "producto", "productos")}>
      <div class={styles.groups}>
        {groups.map((group) => (
          <SuggestionGroup key={group.supplier} group={group} />
        ))}
      </div>
    </Disclosure>
  );
};

// The phone: the same as the computer in one column; «Para pedir» folded, the button in the bar
// (docs/ux/maqueta/phone/orders).
export const OrdersPhone = ({ isBoard }: { isBoard: boolean }): JSX.Element => {
  const orders = useOrders();
  return (
    <div class={styles.stack}>
      <Summary />
      {isBoard ? (
        <OrdersBoard />
      ) : (
        <div class={styles.stack} data-view-pane>
          <ToOrder />
          <OrdersFilterPills class={pills.pills} />
          <PhoneOrderList />
        </div>
      )}
      <ActionBar>
        <Button
          variant="primary"
          size="lg"
          isBlock
          onClick={(event) => (orders.pickerAnchor.value = event.currentTarget as HTMLElement)}
        >
          Hacer un pedido
        </Button>
      </ActionBar>
    </div>
  );
};

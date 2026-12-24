// CU-12 RF-CO-01 RF-CO-06 RF-IN-07
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { ActionBar, Button, Card, CardBody, Disclosure, Hero, Stack } from "@modules/ui-kit/client/ui/index";
import { sumBy } from "@shared/arrays/sumBy";
import { useOrders } from "../useOrders";
import { OrdersBoard } from "./OrdersBoard";
import { OrdersFilterPills } from "./OrdersFilterPills";
import { PhoneOrderList } from "./PhoneOrderList";
import { SuggestionGroup } from "./SuggestionGroup";

const Summary = (): JSX.Element => {
  const { late, onTheWay, drafts, toReceive } = useOrders().summary.value;
  const note = `${onTheWay} en camino · ${countText(late, "atrasado")} · ${countText(drafts, "borrador", { many: "borradores" })}`;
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
  const count = sumBy(groups, ({ products }) => products.length);
  return (
    <Disclosure summary="Para pedir" value={countText(count, "producto")}>
      <Stack>
        {groups.map((group) => (
          <SuggestionGroup key={group.supplier} group={group} />
        ))}
      </Stack>
    </Disclosure>
  );
};

// The phone: the same as the computer in one column (the list is the pane «Lista | Tablero» fades in); «Para pedir» folded, the button in the bar.
export const OrdersPhone = ({ isBoard }: { isBoard: boolean }): JSX.Element => {
  const orders = useOrders();
  return (
    <Stack>
      <Summary />
      {isBoard ? (
        <OrdersBoard />
      ) : (
        <Stack data-view-pane>
          <ToOrder />
          <OrdersFilterPills />
          <PhoneOrderList />
        </Stack>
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
    </Stack>
  );
};

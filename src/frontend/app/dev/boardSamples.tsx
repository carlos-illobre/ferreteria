// Dev gallery: the board, as Pedidos and Costos fijos use it, and its views.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Board, Icon, List, ListItem, useStoredView, ViewSwitch } from "@modules/ui-kit/client/ui/index";
import { withColumnTotals } from "@domain/BoardTotals/withColumnTotals";
import { OrderCard } from "./boardSampleCards";
import {
  sampleColumns,
  sampleMove,
  sampleOrders,
  sampleSub,
  sampleTargets,
  type SampleCol,
  type SampleOrder,
} from "./boardSampleData";
import s from "./BoardSample.module.css";

const empties: Record<SampleCol, string> = {
  sug: "Nada bajo el mínimo",
  draft: "Ningún borrador",
  sent: "Nada en camino",
  partial: "Nada a medias",
  done: "Nada recibido todavía",
  cancel: "Ninguno cancelado",
};

const columnsOf = (orders: SampleOrder[]): typeof sampleColumns =>
  withColumnTotals({
    columns: sampleColumns,
    items: orders,
    columnOf: (o) => o.col,
    amountOf: (o) => o.total,
    emptyOf: (c) => (
      <>
        <Icon name={c.icon} class={s.emptyIcon} />
        <span>{empties[c.id]}</span>
      </>
    ),
  });

const SampleBoard = ({
  orders,
  setOrders,
}: {
  orders: SampleOrder[];
  setOrders: (change: (all: SampleOrder[]) => SampleOrder[]) => void;
}): JSX.Element => (
  <Board<SampleCol, SampleOrder>
    label="Pedidos por estado"
    columns={columnsOf(orders)}
    items={orders}
    idOf={(o) => o.id}
    columnOf={(o) => o.col}
    targetsOf={sampleTargets}
    renderCard={(o) => <OrderCard o={o} />}
    cardClass={(o) => (o.isLate ? (s.late ?? "") : "")}
    moveSub={sampleSub}
    moveTip={(o, to) => (to === "draft" ? `Suma estos productos al borrador de ${o.sup}` : "")}
    onMove={sampleMove(orders, setOrders)}
    onOpen={(id) => console.info("open", id)}
    column="sent"
  />
);

// The orders board alone, at the size it has on its screen.
export const BoardSample = (): JSX.Element => {
  const [orders, setOrders] = useState(sampleOrders);
  return (
    <div class={s.box}>
      <SampleBoard orders={orders} setOrders={setOrders} />
    </div>
  );
};

// «Lista | Tablero» remembered, with the rows that fly to their cards and back.
export const BoardViewsSample = (): JSX.Element => {
  const [orders, setOrders] = useState(sampleOrders);
  const { view, setView } = useStoredView("dev-board");
  return (
    <div class={s.views}>
      <ViewSwitch value={view} onChange={setView} />
      {view === "board" ? (
        <div class={s.box} data-view-pane>
          <SampleBoard orders={orders} setOrders={setOrders} />
        </div>
      ) : (
        <div data-view-pane>
          <List>
            {orders.map((o) => (
              <ListItem key={o.id} viewItem={o.id} end={formatMoney(o.total)}>
                {o.sup} · {o.id}
              </ListItem>
            ))}
          </List>
        </div>
      )}
    </div>
  );
};

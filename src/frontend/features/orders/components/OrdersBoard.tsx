// CU-12 RF-CO-01 RF-CO-02 RF-CO-06 RF-IN-07
import type { JSX } from "preact";
import { Amount, Board, Button, Icon, useViewport } from "@lib/ui/index";
import { boardMove } from "../boardMoves";
import { moveSub, moveTip, targetsOf, type BoardCol, type BoardItem } from "../boardItems";
import type { OrdersStore } from "../OrdersContext";
import { useOrders } from "../useOrders";
import { boardColumns } from "./boardColumns";
import { BoardHelp } from "./BoardHelp";
import { OrderBoardCard } from "./OrderBoardCard";
import cards from "./OrderBoardCard.module.css";
import styles from "./OrdersBoard.module.css";
import pills from "./ordersPills.module.css";

// «Atrasados»: the late ones stand out and the rest step back; on the phone it goes to «Enviado».
const LatePill = (): JSX.Element | null => {
  const orders = useOrders();
  const { isOnlyLate, column } = orders.board;
  const count = orders.summary.value.late;
  const isPhone = useViewport().isPhone.value;
  if (!count) return null;
  const toggle = (): void => {
    isOnlyLate.value = !isOnlyLate.value;
    if (isOnlyLate.value && isPhone) column.value = "sent";
  };
  return (
    <button type="button" class={styles.late} aria-pressed={isOnlyLate.value} onClick={toggle}>
      <Icon name="clock-alert" size="s" />
      Atrasados <b class={styles.n}>{count}</b>
    </button>
  );
};

const pick = (orders: OrdersStore) => (anchor: HTMLElement) => void (orders.pickerAnchor.value = anchor);

const Tools = (): JSX.Element => {
  const orders = useOrders();
  if (useViewport().isPhone.value)
    return <div class={styles.tools}>{orders.summary.value.late > 0 && <LatePill />}</div>;
  return (
    <div class={styles.tools}>
      {/* Its place stays without late ones, as the mockup's #kboLate. */}
      <div class={pills.pills}>
        <LatePill />
      </div>
      <BoardHelp />
      <div class={styles.due}>
        <span class={styles.dueLabel}>Por recibir</span>
        <span class={styles.dueValue}>
          <Amount value={orders.summary.value.toReceive} />
        </span>
      </div>
      <Button
        variant="primary"
        size="lg"
        onClick={(event) => pick(orders)(event.currentTarget as HTMLElement)}
      >
        <Icon name="clipboard-plus" />
        Hacer un pedido
      </Button>
    </div>
  );
};

const isLate = (item: BoardItem): boolean =>
  item.kind === "order" && item.row.isLate && item.row.order.status === "sent";

// The orders by state, one column each, with «Para pedir» first (docs/ux/maqueta orders.html «Tablero»).
export const OrdersBoard = (): JSX.Element => {
  const orders = useOrders();
  const { board } = orders;
  const items = board.items.value;
  const cardClass = (item: BoardItem): string =>
    isLate(item) ? (cards.late ?? "") : board.isOnlyLate.value ? (cards.dim ?? "") : "";
  const open = (id: string): void => {
    const item = items.find((each) => each.id === id);
    if (item?.kind === "sug") orders.openFor(item.group.supplier, true);
    else if (item) orders.open(item.row.order);
  };
  return (
    <div class={styles.view} data-view-pane>
      <Tools />
      <div class={styles.board}>
        <Board<BoardCol, BoardItem>
          label="Pedidos por estado"
          columns={boardColumns(items, pick(orders))}
          items={items}
          idOf={(item) => item.id}
          columnOf={(item) => (item.kind === "sug" ? "sug" : item.row.order.status)}
          targetsOf={targetsOf}
          renderCard={(item) => <OrderBoardCard item={item} />}
          cardClass={cardClass}
          moveSub={moveSub}
          moveTip={moveTip}
          onMove={boardMove(orders)}
          onOpen={open}
          column={board.column.value}
          onColumnChange={(id) => (board.column.value = id)}
        />
      </div>
    </div>
  );
};

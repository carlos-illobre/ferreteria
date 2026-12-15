// CU-12 RF-CO-06 RF-IN-07
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Button, Icon, type BoardColumn, type IconName } from "@lib/ui/index";
import { columnOf, totalOf, type BoardCol, type BoardItem } from "../boardItems";
import styles from "./OrderBoardCard.module.css";

// docs/ux/maqueta orders.html COLS.
const COLUMNS: BoardColumn<BoardCol>[] = [
  {
    id: "sug",
    title: "Para pedir",
    icon: "clipboard-list",
    tone: "action",
    help: "Los productos que bajaron de su stock mínimo, agrupados por proveedor. Al pasarlos a Borrador se suman al pedido de ese proveedor; tocar la tarjeta abre el pedido con esos productos ya sumados.",
  },
  { id: "draft", title: "Borrador", icon: "pen-line" },
  {
    id: "sent",
    title: "Enviado",
    icon: "truck",
    help: "Lo que ya se le pidió al proveedor. Los atrasados van primero, en rojo. Se pasan a Recibido con la foto del remito, en Recepción.",
  },
  { id: "partial", title: "Recibido parcial", shortTitle: "Parcial", icon: "package-minus", tone: "urgent" },
  {
    id: "received",
    title: "Recibido",
    icon: "package-check",
    tone: "success",
    isFoldable: true,
    isFolded: true,
  },
  { id: "cancelled", title: "Cancelado", icon: "circle-x", tone: "muted", isFoldable: true, isFolded: true },
];

const EMPTY: Record<BoardCol, [IconName, string]> = {
  sug: ["circle-check", "Nada bajo el mínimo"],
  draft: ["pen-line", "Ningún borrador"],
  sent: ["truck", "Nada en camino"],
  partial: ["package-minus", "Nada a medias"],
  received: ["package-check", "Nada recibido todavía"],
  cancelled: ["circle-x", "Ninguno cancelado"],
};

interface EmptyProps {
  id: BoardCol;
  hasOrders: boolean;
  onFirst: (anchor: HTMLElement) => void;
}

// No orders at all: «Borrador» offers to start the first one.
const Empty = ({ id, hasOrders, onFirst }: EmptyProps): JSX.Element => {
  if (id === "draft" && !hasOrders)
    return (
      <>
        <Icon name="clipboard-list" class={styles.emptyIcon} />
        <span>Todavía no hay pedidos</span>
        <Button variant="soft" size="sm" onClick={(event) => onFirst(event.currentTarget as HTMLElement)}>
          Armar el primero
        </Button>
      </>
    );
  const [icon, label] = EMPTY[id];
  return (
    <>
      <Icon name={icon} class={styles.emptyIcon} />
      <span>{label}</span>
    </>
  );
};

// Each column with its total (desktop: under the title; phone: above the cards) and its empty box.
export const boardColumns = (items: BoardItem[], onFirst: EmptyProps["onFirst"]): BoardColumn<BoardCol>[] => {
  const hasOrders = items.some(({ kind }) => kind === "order");
  return COLUMNS.map((column) => {
    const sum = items
      .filter((item) => columnOf(item) === column.id)
      .reduce((all, item) => all + totalOf(item), 0);
    return {
      ...column,
      subtitle: sum ? formatMoney(sum) : "",
      phoneSubtitle: sum ? `Total ${formatMoney(sum)}` : "",
      empty: <Empty id={column.id} hasOrders={hasOrders} onFirst={onFirst} />,
    };
  });
};

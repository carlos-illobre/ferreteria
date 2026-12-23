// CU-12 RF-CO-06 RF-IN-07
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Pill } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import type { BoardItem } from "../boardItems";
import type { OrderRow } from "../createOrders";
import { madeOn, onDay, whenText } from "../orderDates";
import { statusLook } from "../orderLook";
import { missingText, namedOf } from "../suggestionText";
import { useOrders } from "../useOrders";
import styles from "./OrderBoardCard.module.css";

type SugItem = Extract<BoardItem, { kind: "sug" }>;

const SHOWN = 2;

// A supplier's products under their minimum: two named, the rest counted.
const Suggestion = ({ item }: { item: SugItem }): JSX.Element => {
  const { group, total } = item;
  const named = namedOf(group, SHOWN);
  const count = group.products.length;
  return (
    <>
      <div class={styles.r1}>
        <Pill tone="outline" class={styles.pill}>
          {group.supplier}
        </Pill>
        <span class={styles.amt}>{formatMoney(total)}</span>
      </div>
      <span class={text.quieter}>{`${countText(count, "producto")} bajo el mínimo`}</span>
      <ul class={styles.items}>
        {named.map((product) => (
          <li key={product.name}>
            <span>{product.name}</span>
            <span class={text.num}>{missingText(product)}</span>
          </li>
        ))}
        {count > SHOWN && (
          <li>
            <span class={text.quieter}>{`y ${count - named.length} más`}</span>
          </li>
        )}
      </ul>
    </>
  );
};

// When it arrives: late in red; received, partly received or cancelled as a pill of its state.
const When = ({ row }: { row: OrderRow }): JSX.Element => {
  const when = whenText(row.order, useOrders().settings.today, row.isLate);
  const look = statusLook(row.order.status);
  if (row.isLate)
    return (
      <>
        <Pill tone="error" icon="clock-alert" class={styles.pill}>
          Atrasado
        </Pill>
        <span class={text.quiet}>{when}</span>
      </>
    );
  if (row.order.status === "draft" || row.order.status === "sent")
    return <span class={text.quiet}>{when}</span>;
  return (
    <Pill tone={look.tone} icon={look.icon} class={styles.pill}>
      {when}
    </Pill>
  );
};

const Order = ({ row }: { row: OrderRow }): JSX.Element => {
  const { order } = row;
  const made = onDay(madeOn(order), useOrders().settings.today);
  return (
    <>
      <div class={styles.r1}>
        <span class={text.row}>{order.supplier}</span>
        <span class={styles.amt}>{formatMoney(row.net)}</span>
      </div>
      <span
        class={text.quieter}
      >{`${order.id} · ${countText(row.lines, "renglón", { many: "renglones" })} · hecho ${made}`}</span>
      <div class={styles.when}>
        <When row={row} />
      </div>
    </>
  );
};

// What a card of the board says.
export const OrderBoardCard = ({ item }: { item: BoardItem }): JSX.Element =>
  item.kind === "sug" ? <Suggestion item={item} /> : <Order row={item.row} />;

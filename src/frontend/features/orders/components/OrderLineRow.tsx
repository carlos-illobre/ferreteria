// CU-12 RF-CO-05 RF-LP-16
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, Stepper, TableCell, TableRow } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { lineDiscount, lineListPrice, lineNet } from "@shared/orders/orderTotals";
import type { OrderLine } from "@shared/orders/types";
import { lineKey } from "../lineKey";
import { useOrder } from "../useOrder";
import { LineTags } from "./LineTags";
import { LineThumb } from "./LineThumb";
import { PercentInput } from "./PercentInput";
import styles from "./OrderLinesTable.module.css";

export interface OrderLineRowProps {
  line: OrderLine;
  // The last one added.
  isLatest?: boolean;
}

const Product = ({ line }: OrderLineRowProps): JSX.Element => (
  <>
    <LineThumb line={line} class={styles.thumb} />
    <span class={styles.name}>
      <span class={`${text.row} ${styles.small}`}>{line.name}</span>
      <span class={text.quieter}>
        {line.code ?? "Sin código"}
        <LineTags line={line} />
      </span>
    </span>
  </>
);

// RF-CO-05: the order's discount, or one of its own (outlined).
const Discount = ({ line }: OrderLineRowProps): JSX.Element => {
  const order = useOrder();
  const isOwn = line.discount !== null;
  return (
    <PercentInput
      value={lineDiscount(line, order.order.value.discount)}
      label="Descuento"
      isLine
      isOwn={isOwn}
      isReadOnly={!order.isDraft.value}
      tip={isOwn ? "Descuento propio de este renglón" : "El del pedido"}
      onChange={(value) => order.setLineDiscount(lineKey(line), value)}
    />
  );
};

const Remove = ({ line }: OrderLineRowProps): JSX.Element => {
  const order = useOrder();
  return (
    <Button
      variant="plain"
      size="sm"
      icon="trash-2"
      isIcon
      label="Sacar"
      data-shortcut="order.remove"
      onClick={() => order.remove(lineKey(line))}
    />
  );
};

// One line: only a draft changes its quantity or discount, or takes it out; once sent it is read (RF-CO-06).
export const OrderLineRow = ({ line, isLatest = false }: OrderLineRowProps): JSX.Element => {
  const order = useOrder();
  const key = lineKey(line);
  const isDraft = order.isDraft.value;
  const { discount } = order.order.value;
  return (
    <TableRow isMarkable={isDraft} isLatest={isLatest}>
      <TableCell isLead>
        <Product line={line} />
      </TableCell>
      <TableCell>
        {isDraft ? (
          <Stepper
            value={String(line.quantity)}
            class={styles.qty}
            data-shortcut="order.quantity"
            onStep={(way) => order.step(key, way)}
          />
        ) : (
          <span class={`${text.body} ${text.num}`}>{line.quantity}</span>
        )}
      </TableCell>
      <TableCell isRight class={`${text.quiet} ${text.num}`}>
        {formatMoney(lineListPrice(line))}
      </TableCell>
      <TableCell isRight>
        <Discount line={line} />
      </TableCell>
      <TableCell isRight class={`${text.row} ${text.num} ${styles.small}`}>
        {formatMoney(lineNet(line, discount))}
      </TableCell>
      {isDraft && (
        <TableCell>
          <Remove line={line} />
        </TableCell>
      )}
    </TableRow>
  );
};

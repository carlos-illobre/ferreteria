// CU-12 RF-CO-05
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { formatPercent } from "@modules/es-ar/shared/formatPercent";
import { Button } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { chainPercent } from "@shared/orders/chainText";
import { useOrder } from "../useOrder";
import styles from "./OrderTotals.module.css";

export interface OrderTotalsProps {
  class?: string | undefined;
  // Each discount with what it leaves, and its «✕» while they can be changed.
  hasSteps?: boolean;
}

const Row = ({ label, amount }: { label: string; amount: string | null }): JSX.Element => (
  <div class={`${styles.line} ${text.quiet}`}>
    <span>{label}</span>
    {amount !== null && <span class={text.num}>{amount}</span>}
  </div>
);

const List = (): JSX.Element => {
  const { order, totals } = useOrder();
  const hasVatIn = order.value.lines.some((line) => line.listIncludesVat);
  return <Row label={hasVatIn ? "Lista, sin su IVA" : "Lista"} amount={formatMoney(totals.value.list)} />;
};

const Steps = (): JSX.Element => {
  const order = useOrder();
  const remove = (gone: number): void =>
    order.setDiscounts(order.discounts.value.filter((_, position) => position !== gone));
  return (
    <>
      {order.steps.value.map(({ percent, net }, position) => (
        <div key={position} class={`${styles.line} ${styles.step} ${text.quiet}`}>
          <span>{`− ${formatPercent(percent)}`}</span>
          {net !== null && <span class={text.num}>{formatMoney(net)}</span>}
          {order.canDiscount.value && (
            <Button
              variant="plain"
              size="sm"
              icon="x"
              isIcon
              label={`Sacar el descuento de ${formatPercent(percent)}`}
              class={styles.remove}
              onClick={() => remove(position)}
            />
          )}
        </div>
      ))}
    </>
  );
};

// What the discounts take, all together. From the rounded amounts on screen, so that they add up.
const Discounts = (): JSX.Element => {
  const order = useOrder();
  const { list, net } = order.totals.value;
  const chain = order.discounts.value;
  const taken = `− ${formatMoney(Math.round(list) - Math.round(net))}`;
  const hasOwn = order.order.value.lines.some((line) => line.discounts !== null);
  const real = `Descuento real ${chainPercent(chain)}`;
  if (chain.length < 2) return <Row label="Descuentos" amount={taken} />;
  if (!hasOwn) return <Row label={real} amount={taken} />;
  return (
    <>
      <Row label={real} amount={null} />
      <Row label="Descuentos, con los propios" amount={taken} />
    </>
  );
};

const Totals = (): JSX.Element => {
  const { net, withVat, lines } = useOrder().totals.value;
  return (
    <>
      <div class={styles.line}>
        <span class={text.row}>Total sin IVA</span>
        <span class={`${text.row} ${text.num}`}>{formatMoney(net)}</span>
      </div>
      <div class={`${styles.line} ${text.quieter}`}>
        <span>{`${countText(lines, "renglón", { many: "renglones" })} · con IVA`}</span>
        <span class={text.num}>{formatMoney(withVat)}</span>
      </div>
    </>
  );
};

// List, discounts, the net without VAT and, smaller, with the VAT of each product. All but the last without it: of a list that
// includes it, the first says so.
export const OrderTotals = (props: OrderTotalsProps): JSX.Element => {
  const order = useOrder();
  const isStepped = props.hasSteps && order.steps.value.length > 1;
  const room = isStepped && order.canDiscount.value && styles.canRemove;
  return (
    <div class={[styles.totals, room, props.class].filter(Boolean).join(" ")}>
      <List />
      {isStepped && <Steps />}
      <Discounts />
      <Totals />
    </div>
  );
};

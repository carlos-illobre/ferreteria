// RF-PR-15: a line's cost, «Costo $ 16 con IVA»: with little room it folds before «con IVA», never inside the amount.
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";

export const CostText = ({ cost }: { cost: number }): JSX.Element => (
  <>
    <span class={text.num}>{`Costo ${formatMoney(cost)}`}</span> <span class={text.num}>con IVA</span>
  </>
);

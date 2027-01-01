// CU-09
// RF-PR-04, RF-PR-06: how the total comes out, open by default; it stays as left during the sale.
import type { JSX } from "preact";
import { Disclosure, GroupHead, Help } from "@modules/ui-kit/client/ui/index";
import { useSell } from "../useSell";
import { pendingText } from "./pendingText";
import { WhySteps } from "./WhySteps";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./TotalWhy.module.css";

export interface TotalWhyProps {
  hasTotal: boolean;
}

export const TotalWhy = ({ hasTotal }: TotalWhyProps): JSX.Element | null => {
  const sell = useSell();
  const pending = sell.pendingCount.value;
  if (!sell.lines.value.length) return null;
  return (
    <Disclosure
      class={styles.why}
      data-shortcut="sell.totalWhy"
      isOpen={sell.isWhyOpen.value}
      onToggle={(isOpen) => (sell.isWhyOpen.value = isOpen)}
      summary={
        <>
          <GroupHead as="span" isFlush class={text.grow}>
            Cómo sale el total
          </GroupHead>
          {/* Its «?» opens the help without folding the list. */}
          <span class={styles.help} onClick={(event) => event.preventDefault()}>
            <Help title="Cómo sale el total" width={320}>
              <p>
                Cada producto: cantidad por precio por unidad. Se suman, se aplica el recargo del medio de
                pago si tiene y, al final, se redondea hacia arriba el total. Es el único redondeo.
              </p>
              <p>
                El IVA ya está dentro del precio de cada producto, también de los puestos a mano: «IVA
                incluido» dice cuánto es, no se suma otra vez.
              </p>
              <p>
                Tocá un producto para ver cómo sale su precio: la lista del proveedor (con el descuento del
                último pedido, si lo hubo), el porcentaje de ganancia y el IVA.
              </p>
            </Help>
          </span>
        </>
      }
    >
      <WhySteps hasTotal={hasTotal} />
      {pending > 0 && (
        <span
          class={styles.hint}
        >{`${pendingText(pending)}: elegí su ganancia en el renglón o poné el precio a mano.`}</span>
      )}
    </Disclosure>
  );
};

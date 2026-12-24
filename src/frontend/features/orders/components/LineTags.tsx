// CU-12 CU-13 RF-LP-16
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Pill } from "@modules/ui-kit/client/ui/index";
import type { OrderLine } from "@shared/orders/types";
import styles from "./OrderLinesTable.module.css";

// RF-LP-16: the offer it is ordered at; once something came, how many of the line arrived.
export const LineTags = ({ line }: { line: OrderLine }): JSX.Element => (
  <>
    {line.offer && (
      <>
        {" "}
        <Pill tone="action" icon="tag" class={styles.tag}>
          {`Oferta ${formatMoney(line.offer.price)} · vence ${line.offer.until}`}
        </Pill>
      </>
    )}
    {line.received !== null && line.received < line.quantity && (
      <>
        {" "}
        <Pill tone="urgent" class={styles.tag}>{`Llegaron ${line.received} de ${line.quantity}`}</Pill>
      </>
    )}
  </>
);

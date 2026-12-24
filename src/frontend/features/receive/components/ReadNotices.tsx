// CU-13 RF-CO-06 RF-CO-07 RF-CO-09
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { isPriceOff } from "@shared/receive/lineCheck";
import { useReceive } from "../useReceive";
import { priceText, shortText } from "../receiveTexts";
import styles from "./ReadCard.module.css";

// Over the lines: without an order it is received all the same; with one, what came short leaves it
// «recibido parcial» and a different price goes to Anomalías.
export const ReadNotices = (): JSX.Element => {
  const receive = useReceive();
  const order = receive.order.value;
  if (!receive.supplier.value) return <></>;
  if (order === null)
    return (
      <div class={styles.notes}>
        <Notice tone="info" icon="info" isInline>
          {`No hay un pedido abierto a ${receive.supplier.value}: se recibe igual y queda sin pedido.`}
        </Notice>
      </div>
    );
  const lines = receive.lines.value;
  return (
    <div class={styles.notes}>
      {lines
        .filter(({ quantity, orderedQuantity }) => orderedQuantity !== null && quantity < orderedQuantity)
        .map((line) => (
          <Notice key={line.readText} tone="urgent" icon="triangle-alert" isInline>
            {`${shortText(line)}: el pedido queda `}
            <b>recibido parcial</b>.
          </Notice>
        ))}
      {lines
        .filter((line) => isPriceOff(line, order))
        .map((line) => (
          <Notice key={line.readText} tone="urgent" icon="triangle-alert" isInline>
            {`${priceText(line)}: queda registrado en `}
            <b>Anomalías</b>.
          </Notice>
        ))}
    </div>
  );
};

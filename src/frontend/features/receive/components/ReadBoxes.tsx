// CU-13 RF-CO-02 RF-CO-07
import type { ComponentChildren, JSX } from "preact";
import { Input, MiniStat, Pill, Stack } from "@modules/ui-kit/client/ui/index";
import { textLimits } from "@shared/bounds/textLimits";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import type { DeliveryNote } from "@shared/receive/types";
import { useReceive } from "../useReceive";
import { ORDER_STATUS } from "../receiveTexts";
import styles from "./ReadCard.module.css";

// The boxes' value line.
const Value = ({ children }: { children: ComponentChildren }): JSX.Element => (
  <span class={text.row}>{children}</span>
);

const OrderBox = (): JSX.Element => {
  const order = useReceive().order.value;
  return (
    <MiniStat label="Pedido" size="sm">
      <Value>
        {order ? (
          <>
            {order.id} <Pill tone="outline">{ORDER_STATUS[order.status]}</Pill>
          </>
        ) : (
          "Sin pedido"
        )}
      </Value>
    </MiniStat>
  );
};

// The delivery note's number; loaded by hand it is typed, and optional.
const NumberBox = ({ number }: { number: string }): JSX.Element => {
  const receive = useReceive();
  return (
    <MiniStat label="Remito" size="sm">
      {receive.isManual.value && receive.step.value === "verify" ? (
        <Input
          value={number}
          label="Número del remito"
          maxLength={textLimits.deliveryNote}
          placeholder="Sin número"
          isNumeric
          onInput={receive.setNumber}
        />
      ) : (
        <Value>
          <span class={`${text.num} ${styles.number}`}>{number}</span>
        </Value>
      )}
    </MiniStat>
  );
};

// What was read on top: supplier (tap to correct it), number, date and the open order.
export const ReadBoxes = ({ note }: { note: DeliveryNote }): JSX.Element => {
  const receive = useReceive();
  return (
    <Stack gap="s2" isStaggered class={styles.top}>
      <MiniStat
        label="Proveedor"
        size="sm"
        tip="Corregir el proveedor"
        onClick={receive.step.value === "verify" ? receive.pickSupplier : undefined}
      >
        <Value>{receive.supplier.value || "Elegí el proveedor"}</Value>
      </MiniStat>
      <NumberBox number={note.number} />
      <MiniStat label="Fecha" size="sm">
        <Value>{dayMonthYear(note.date)}</Value>
      </MiniStat>
      <OrderBox />
    </Stack>
  );
};

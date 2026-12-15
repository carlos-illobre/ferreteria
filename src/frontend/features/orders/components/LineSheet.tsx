// CU-12 RF-CO-05 RNF-06
import type { JSX } from "preact";
import { Button, Field, Icon, Input, Overlay, Stepper } from "@lib/ui/index";
import { lineDiscount } from "@shared/orders/orderTotals";
import type { OrderLine } from "@shared/orders/types";
import { lineKey } from "../lineKey";
import { useOrder } from "../useOrder";
import { LineTags } from "./LineTags";
import text from "./ordersText.module.css";
import styles from "./PhoneLines.module.css";

export interface LineSheetProps {
  line: OrderLine;
  onClose: () => void;
}

const parse = (value: string): number => parseFloat(value.replace(",", "."));

// RNF-06: on the phone a line is tapped to change its quantity and discount, or take it out
// (docs/ux/maqueta order.html phoneLine).
const Foot = ({ line, onClose }: LineSheetProps): JSX.Element => {
  const order = useOrder();
  const remove = (): void => {
    onClose();
    order.remove(lineKey(line));
  };
  return (
    <>
      <Button variant="plain" onClick={remove}>
        <Icon name="trash-2" size="s" />
        Sacar
      </Button>
      <span class={styles.spacer} />
      <Button variant="soft" onClick={onClose}>
        Cerrar
      </Button>
    </>
  );
};

export const LineSheet = ({ line, onClose }: LineSheetProps): JSX.Element => {
  const order = useOrder();
  const key = lineKey(line);
  return (
    <Overlay title="Renglón" foot={<Foot line={line} onClose={onClose} />} onClose={onClose}>
      <div class={styles.stack}>
        <div class={text.row}>{line.name}</div>
        {line.offer && <LineTags line={line} />}
        <Field label="Cantidad">
          <Stepper
            value={String(line.quantity)}
            unit=""
            hasPhoneForm={false}
            class={styles.qty}
            onStep={(way) => order.step(key, way)}
          />
        </Field>
        <Field label="Descuento de este renglón">
          <div class={styles.discount}>
            <Input
              value={String(lineDiscount(line, order.order.value.discount))}
              label="Descuento de este renglón"
              isNumeric
              inputMode="decimal"
              suffix="%"
              onInput={(value) => Number.isNaN(parse(value)) || order.setLineDiscount(key, parse(value))}
            />
          </div>
        </Field>
      </div>
    </Overlay>
  );
};

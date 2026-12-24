// CU-12 RF-CO-05 RNF-06
import type { JSX } from "preact";
import { parseDecimal } from "@modules/es-ar/shared/parseDecimal";
import { textLimits } from "@shared/bounds/textLimits";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Field, Input, Overlay, OverlayFoot, Stack, Stepper } from "@modules/ui-kit/client/ui/index";
import { lineDiscount } from "@shared/orders/orderTotals";
import type { OrderLine } from "@shared/orders/types";
import { lineKey } from "../lineKey";
import { useOrder } from "../useOrder";
import { LineTags } from "./LineTags";
import styles from "./PhoneLines.module.css";

export interface LineSheetProps {
  line: OrderLine;
  onClose: () => void;
}

// RNF-06: on the phone a line is tapped to change its quantity and discount, or take it out.
const Foot = ({ line, onClose }: LineSheetProps): JSX.Element => {
  const order = useOrder();
  const remove = (): void => {
    onClose();
    order.remove(lineKey(line));
  };
  const start = (
    <Button variant="plain" icon="trash-2" onClick={remove}>
      Sacar
    </Button>
  );
  return (
    <OverlayFoot start={start}>
      <Button variant="soft" onClick={onClose}>
        Cerrar
      </Button>
    </OverlayFoot>
  );
};

export const LineSheet = ({ line, onClose }: LineSheetProps): JSX.Element => {
  const order = useOrder();
  const key = lineKey(line);
  const setDiscount = (value: string): void => {
    const discount = parseDecimal(value);
    if (discount !== null) order.setLineDiscount(key, discount);
  };
  return (
    <Overlay title="Renglón" foot={<Foot line={line} onClose={onClose} />} onClose={onClose}>
      <Stack>
        <div class={text.row}>{line.name}</div>
        {line.offer && <LineTags line={line} />}
        <Field label="Cantidad">
          <Stepper
            value={String(line.quantity)}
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
              maxLength={textLimits.number}
              isNumeric
              inputMode="decimal"
              suffix="%"
              onInput={setDiscount}
            />
          </div>
        </Field>
      </Stack>
    </Overlay>
  );
};

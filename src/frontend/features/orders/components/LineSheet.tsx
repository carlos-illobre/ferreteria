// CU-12 RF-CO-05 RNF-06
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Field, Overlay, OverlayFoot, Stack, Stepper } from "@modules/ui-kit/client/ui/index";
import type { OrderLine } from "@shared/orders/types";
import { lineKey } from "../lineKey";
import { useOrder } from "../useOrder";
import { LineDiscount } from "./LineDiscount";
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
    <OverlayFoot start={order.isDraft.value && start}>
      <Button variant="soft" onClick={onClose}>
        Cerrar
      </Button>
    </OverlayFoot>
  );
};

export const LineSheet = ({ line, onClose }: LineSheetProps): JSX.Element => {
  const order = useOrder();
  const key = lineKey(line);
  return (
    <Overlay title="Renglón" foot={<Foot line={line} onClose={onClose} />} onClose={onClose}>
      <Stack>
        <div class={text.row}>{line.name}</div>
        {line.offer && <LineTags line={line} />}
        {order.isDraft.value && (
          <Field label="Cantidad">
            <Stepper
              value={String(line.quantity)}
              hasPhoneForm={false}
              class={styles.qty}
              onStep={(way) => order.step(key, way)}
            />
          </Field>
        )}
        <Field label="Descuento de este renglón">
          <LineDiscount line={line} isBig />
        </Field>
        {line.discounts && (
          <Button
            variant="plain"
            size="sm"
            class={styles.back}
            onClick={() => order.setLineDiscounts(key, order.order.value.discounts)}
          >
            Usar el del pedido
          </Button>
        )}
      </Stack>
    </Overlay>
  );
};

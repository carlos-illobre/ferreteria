// CU-12 RF-CO-01
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { GroupHead, Help, Segmented } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { dateText } from "@modules/es-ar/shared/dateText";
import { arrivalQuick } from "../arrivalQuick";
import { arrivalText } from "../orderStatusText";
import { useOrder } from "../useOrder";
import styles from "./OrderSide.module.css";

const PICK = "pick";

// The shortcuts, and «Elegir…» opens the calendar next to it.
const WhenPicker = (): JSX.Element => {
  const order = useOrder();
  const box = useRef<HTMLDivElement>(null);
  const quick = arrivalQuick(order.settings.today);
  const expected = order.order.value.expectedOn;
  // While the calendar is open, «Elegir…» is the one chosen.
  const isPicking = order.calendarAnchor.value !== null;
  const value = (!isPicking && quick.find(({ date }) => date === expected)?.date) || PICK;
  const pick = (choice: string): void => {
    if (choice !== PICK) return order.setExpected(choice);
    const anchor = box.current?.querySelectorAll("button")[quick.length];
    if (anchor) order.calendarAnchor.value = anchor;
  };
  return (
    <>
      <div ref={box}>
        <Segmented
          label="Cuándo llega"
          isBlock
          options={[
            ...quick.map(({ label, date }) => ({ value: date, label })),
            { value: PICK, label: "Elegir…" },
          ]}
          value={value}
          onChange={pick}
        />
      </div>
      <span class={text.quieter}>{expected ? dateText(expected) : "Sin fecha"}</span>
    </>
  );
};

// RF-CO-01: when the goods are expected; chosen while it is a draft, read once it was sent.
export const OrderWhen = (): JSX.Element => {
  const order = useOrder();
  return (
    <div class={styles.group}>
      <GroupHead class={styles.label}>
        Llega
        <Help title="Fecha esperada">
          La fecha en que esperamos la mercadería. Si pasa y no llegó, el pedido aparece como atrasado.
        </Help>
      </GroupHead>
      {order.isDraft.value ? (
        <WhenPicker />
      ) : (
        <span class={text.quieter}>{arrivalText(order.order.value)}</span>
      )}
    </div>
  );
};

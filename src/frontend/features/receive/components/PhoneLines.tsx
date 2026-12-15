// CU-13 RF-CO-02 RF-CO-07 RF-CO-08 RNF-06
import type { JSX } from "preact";
import { List, ListItem, Stepper } from "@lib/ui/index";
import { formatMoney } from "@lib/format/formatMoney";
import { lineCheck } from "@shared/receive/lineCheck";
import type { ReceivedLine } from "@shared/receive/types";
import { useReceive } from "../useReceive";
import { CHECK_LOOK, lineNote } from "../lineTexts";
import { LineThumb } from "./LineThumb";
import text from "./receiveText.module.css";
import styles from "./PhoneLines.module.css";

const Line = ({ line, index }: { line: ReceivedLine; index: number }): JSX.Element => {
  const receive = useReceive();
  const order = receive.order.value;
  const product = receive.products.value.find(({ id }) => id === line.productId);
  const note = lineNote(line, order);
  const stepper = (
    <Stepper
      value={String(line.quantity)}
      unit=""
      class={styles.qty}
      onStep={(direction) => receive.stepLine(index, direction)}
    />
  );
  return (
    <ListItem lead={<LineThumb product={product} />} end={stepper}>
      <span class={text.row}>{product?.name ?? line.provisionalName}</span>
      <span class={`${text.quieter} ${text.num}`}>{formatMoney(line.price)}</span>
      <span
        class={text.quieter}
      >{`${CHECK_LOOK[lineCheck(line, order)].label}${note ? ` · ${note}` : ""}`}</span>
      <span class={styles.read}>{`Leído: «${line.readText}»`}</span>
    </ListItem>
  );
};

// RNF-06: on the phone too the quantity is corrected and the price is seen (docs/ux/maqueta phLines).
export const PhoneLines = (): JSX.Element => (
  <List>
    {useReceive().lines.value.map((line, index) => (
      <Line key={line.readText} line={line} index={index} />
    ))}
  </List>
);

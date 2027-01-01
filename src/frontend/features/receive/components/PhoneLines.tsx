// CU-13 RF-CO-02 RF-CO-07 RF-CO-08 RNF-06
import { Fragment, type JSX } from "preact";
import { Empty, List, ListItem, Stepper } from "@modules/ui-kit/client/ui/index";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { lineCheck } from "@shared/receive/lineCheck";
import type { NoteRow } from "../createReceive";
import { isLocked } from "../noteSheet";
import { useReceive } from "../useReceive";
import { CHECK_LOOK, lineNote } from "../lineTexts";
import { LineThumb } from "./LineThumb";
import { hasChoice, LineChoice } from "./LineChoice";
import { LineRead } from "./LineRead";
import styles from "./PhoneLines.module.css";

const Line = ({ line, index }: { line: NoteRow; index: number }): JSX.Element => {
  const receive = useReceive();
  const order = receive.order.value;
  const product = receive.products.value.find(({ id }) => id === line.productId);
  const note = lineNote(line, order);
  const stepper = (
    <Stepper
      value={String(line.quantity)}
      class={styles.qty}
      onStep={(direction) => receive.stepLine(index, direction)}
    />
  );
  return (
    <ListItem isLocked={isLocked(receive, line)} lead={<LineThumb product={product} />} end={stepper}>
      <span class={text.row}>{product?.name ?? line.provisionalName}</span>
      <span class={`${text.quieter} ${text.num}`}>{formatMoney(line.price)}</span>
      <span
        class={text.quieter}
      >{`${CHECK_LOOK[lineCheck(line, order)].label}${note ? ` · ${note}` : ""}`}</span>
      <LineRead line={line} />
    </ListItem>
  );
};

// RNF-06: on the phone too the quantity is corrected and the price is seen. Loaded by hand, before the
// first product is found, it says what to do.
export const PhoneLines = (): JSX.Element => {
  const receive = useReceive();
  const lines = receive.lines.value;
  if (!lines.length)
    return (
      <Empty icon="package-search" title="Todavía no hay productos" isEntering>
        Buscá cada producto que llegó: se suma con 1 y la cantidad se corrige acá.
      </Empty>
    );
  return (
    <List>
      {lines.map((line, index) => (
        <Fragment key={line.id}>
          <Line line={line} index={index} />
          {hasChoice(line) && (
            <ListItem isLocked={isLocked(receive, line)}>
              <LineChoice line={line} />
            </ListItem>
          )}
        </Fragment>
      ))}
    </List>
  );
};

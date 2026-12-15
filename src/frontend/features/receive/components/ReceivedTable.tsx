// CU-13 RF-CO-02 RF-CO-07 RF-CO-08 RF-CO-09 RF-IN-09
import type { JSX } from "preact";
import { Pill, Stepper, Table, TableCell, TableRow } from "@lib/ui/index";
import { formatMoney } from "@lib/format/formatMoney";
import { lineCheck } from "@shared/receive/lineCheck";
import type { ReceivedLine } from "@shared/receive/types";
import { useReceive } from "../useReceive";
import { CHECK_LOOK, lineNote, orderedNote } from "../lineTexts";
import { LineThumb } from "./LineThumb";
import text from "./receiveText.module.css";
import styles from "./ReceivedTable.module.css";

const COLUMNS = [
  { label: "Producto" },
  { label: "Llegó", isRight: true },
  { label: "P. unit.", isRight: true },
  { label: "Estado" },
];

const ProductCell = ({ line }: { line: ReceivedLine }): JSX.Element => {
  const product = useReceive().products.value.find(({ id }) => id === line.productId);
  return (
    <TableCell isLead>
      <LineThumb product={product} />
      <span class={styles.name}>
        <span class={styles.product}>{product?.name ?? `${line.provisionalName ?? ""} (provisorio)`}</span>
        <span class={styles.read}>{`Leído: «${line.readText}»`}</span>
      </span>
    </TableCell>
  );
};

// One line read: what it is, how many came (to correct), its price and how it compares with the order.
const Row = ({ line, index }: { line: ReceivedLine; index: number }): JSX.Element => {
  const receive = useReceive();
  const order = receive.order.value;
  const check = lineCheck(line, order);
  const { tone, icon, label } = CHECK_LOOK[check];
  const [ordered, note] = [orderedNote(line, order), lineNote(line, order)];
  return (
    <TableRow {...(check === "diff" ? { tone: "urgent" as const } : {})}>
      <ProductCell line={line} />
      <TableCell isRight>
        <Stepper
          value={String(line.quantity)}
          unit=""
          hasPhoneForm={false}
          class={styles.qty}
          onStep={(direction) => receive.stepLine(index, direction)}
        />
        {ordered && <div class={`${text.quieter} ${styles.under}`}>{ordered}</div>}
      </TableCell>
      <TableCell isRight class={text.num}>
        {formatMoney(line.price)}
      </TableCell>
      <TableCell>
        <Pill tone={tone} icon={icon} class={styles.pill}>
          {label}
        </Pill>
        {note && <div class={`${text.quieter} ${styles.under}`}>{note}</div>}
      </TableCell>
    </TableRow>
  );
};

// The lines read, linked to the catalog and the open order (docs/ux/maqueta/desktop/receive linesHtml).
export const ReceivedTable = (): JSX.Element => (
  <Table columns={COLUMNS} class={styles.lines}>
    {useReceive().lines.value.map((line, index) => (
      <Row key={line.readText} line={line} index={index} />
    ))}
  </Table>
);

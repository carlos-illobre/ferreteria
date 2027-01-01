// CU-13 RF-CO-02 RF-CO-07 RF-CO-08 RF-CO-09 RF-IN-09
import { Fragment, type JSX } from "preact";
import { Empty, Pill, Stepper, Table, TableCell, TableRow } from "@modules/ui-kit/client/ui/index";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { lineCheck } from "@shared/receive/lineCheck";
import type { NoteRow } from "../createReceive";
import { isLocked } from "../noteSheet";
import { useReceive } from "../useReceive";
import { CHECK_LOOK, lineNote, orderedNote } from "../lineTexts";
import { LineThumb } from "./LineThumb";
import { hasChoice, LineChoice } from "./LineChoice";
import { LineRead } from "./LineRead";
import styles from "./ReceivedTable.module.css";

const COLUMNS = [
  { label: "Producto" },
  { label: "Llegó", isRight: true },
  { label: "P. unit.", isRight: true },
  { label: "Estado" },
];

const ProductCell = ({ line }: { line: NoteRow }): JSX.Element => {
  const product = useReceive().products.value.find(({ id }) => id === line.productId);
  return (
    <TableCell isLead>
      <LineThumb product={product} />
      <span class={styles.name}>
        <span class={styles.product}>{product?.name ?? `${line.provisionalName ?? ""} (provisorio)`}</span>
        <LineRead line={line} />
      </span>
    </TableCell>
  );
};

// One line read: what it is, how many came (to correct), its price and how it compares with the order.
const Row = ({ line, index }: { line: NoteRow; index: number }): JSX.Element => {
  const receive = useReceive();
  const order = receive.order.value;
  const check = lineCheck(line, order);
  const { tone, icon, label } = CHECK_LOOK[check];
  const [ordered, note] = [orderedNote(line, order), lineNote(line, order)];
  return (
    <TableRow isLocked={isLocked(receive, line)} {...(check === "diff" ? { tone: "urgent" as const } : {})}>
      <ProductCell line={line} />
      <TableCell isRight>
        <Stepper
          value={String(line.quantity)}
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

const Choice = ({ line }: { line: NoteRow }): JSX.Element => (
  <TableRow tone="sunken" isLocked={isLocked(useReceive(), line)}>
    <TableCell colSpan={COLUMNS.length}>
      <LineChoice line={line} />
    </TableCell>
  </TableRow>
);

// Loaded by hand, before the first product is found.
const NoLines = (): JSX.Element => (
  <Empty icon="package-search" title="Todavía no hay productos" isEntering>
    Buscá cada producto que llegó: se suma con 1 y la cantidad se corrige acá.
  </Empty>
);

// The lines read (or found by hand), linked to the catalog and the open order.
export const ReceivedTable = (): JSX.Element => {
  const lines = useReceive().lines.value;
  return (
    <Table columns={COLUMNS} class={styles.lines} empty={lines.length ? undefined : <NoLines />}>
      {lines.map((line, index) => (
        <Fragment key={line.id}>
          <Row line={line} index={index} />
          {hasChoice(line) && <Choice line={line} />}
        </Fragment>
      ))}
    </Table>
  );
};

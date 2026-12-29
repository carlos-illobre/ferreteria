// CU-26 RF-RS-16 RF-RS-26: every line of a receipt with where its amount comes from; one that was corrected, with its reason and what was
// worked out.
import type { JSX } from "preact";
import type { ReceiptDetail, ReceiptLine } from "@modules/payslip/shared/receiptViews";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  Card,
  CardBody,
  Disclosure,
  Empty,
  GroupHead,
  List,
  ListItem,
  Table,
  TableCell,
  TableRow,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import { formatCents } from "../formatCents";
import { Cents } from "./Cents";
import { type LineProps, ReceiptLineName } from "./ReceiptLineName";
import styles from "../Payslips.module.css";

export interface ReceiptLinesProps {
  receipt: ReceiptDetail;
  // Null: nothing can be corrected here.
  onCorrect: ((line: ReceiptLine) => void) | null;
}

const columns = [
  { label: "Concepto" },
  { label: "Unidad", isRight: true },
  { label: "Base", isRight: true },
  { label: "Monto", isRight: true },
];
const groups = [
  ["taxable", "Remunerativo"],
  ["nonTaxable", "No remunerativo"],
  ["deduction", "Descuentos"],
] as const;

// The deductions are taken off: with their minus.
const signed = ({ kind }: ReceiptLine, cents: number): number => (kind === "deduction" ? -cents : cents);

const Amounts = ({ line, reason }: LineProps): JSX.Element => (
  <span class={styles.end}>
    <Cents class={text.row} cents={signed(line, line.cents)} />
    {reason !== undefined && (
      <Cents class={`${text.quieter} ${styles.struck}`} cents={signed(line, line.calculated)} />
    )}
  </span>
);

const Row = (props: LineProps): JSX.Element => {
  const { line, reason, onOpen } = props;
  return (
    <TableRow
      {...(reason === undefined ? {} : { tone: "urgent" as const })}
      {...(onOpen ? { onClick: onOpen } : {})}
    >
      <TableCell>
        <ReceiptLineName {...props} />
      </TableCell>
      <TableCell isRight class={`${text.quiet} ${text.num}`}>
        {line.unit}
      </TableCell>
      <TableCell isRight class={`${text.quiet} ${text.num}`}>
        {formatCents(line.base)}
      </TableCell>
      <TableCell isRight>
        <Amounts {...props} />
      </TableCell>
    </TableRow>
  );
};
const Item = (props: LineProps): JSX.Element => (
  <ListItem end={<Amounts {...props} />} {...(props.onOpen ? { onClick: props.onOpen } : {})}>
    <ReceiptLineName {...props} hasBase />
  </ListItem>
);

const drawnWith =
  (Piece: typeof Row, { receipt, onCorrect }: ReceiptLinesProps) =>
  (kind: ReceiptLine["kind"]): JSX.Element[] =>
    (receipt.lines ?? [])
      .filter((line) => line.kind === kind)
      .map((line) => (
        <Piece
          key={line.id}
          line={line}
          reason={receipt.corrections[line.id]?.reason}
          onOpen={onCorrect ? () => onCorrect(line) : undefined}
        />
      ));

const PhoneLines = (props: ReceiptLinesProps): JSX.Element => {
  const items = drawnWith(Item, props);
  const { totals } = props.receipt;
  return (
    <>
      {groups.map(([kind, title]) => (
        <div key={kind}>
          <GroupHead>{title}</GroupHead>
          <List>{items(kind)}</List>
        </div>
      ))}
      {/* RF-RS-59: what the business pays on top, folded: it is not taken from the employee. */}
      <Card>
        <CardBody>
          <Disclosure summary="Lo que paga el comercio" value={<Cents cents={Number(totals?.employer)} />}>
            <List>{items("employer")}</List>
          </Disclosure>
        </CardBody>
      </Card>
    </>
  );
};

const Group = ({ title }: { title: string }): JSX.Element => (
  <TableRow isMarkable={false}>
    <TableCell colSpan={4} class={styles.groupCell}>
      <GroupHead as="span" isFlush>
        {title}
      </GroupHead>
    </TableCell>
  </TableRow>
);

const NoLines = (): JSX.Element => (
  <Empty icon="calculator" title="Todavía no se puede calcular">
    <div class={text.quiet}>Cuando estén los datos que faltan, acá van los renglones.</div>
  </Empty>
);

export const ReceiptLines = (props: ReceiptLinesProps): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  if (!props.receipt.lines) return isPhone ? null : <NoLines />;
  if (isPhone) return <PhoneLines {...props} />;
  const rows = drawnWith(Row, props);
  const all = [...groups, ["employer", "Lo que paga el comercio, aparte del sueldo"] as const];
  return (
    <Table columns={columns} class={styles.scroll}>
      {all.flatMap(([kind, title]) => [<Group key={kind} title={title} />, ...rows(kind)])}
    </Table>
  );
};

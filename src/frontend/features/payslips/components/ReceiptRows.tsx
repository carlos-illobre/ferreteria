// CU-26 RF-RS-43: the receipts, last month first: a table on the computer, a list on the phone.
import type { JSX } from "preact";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import {
  Avatar,
  Icon,
  List,
  ListItem,
  RowName,
  Table,
  TableCell,
  TableRow,
  useViewport,
} from "@modules/ui-kit/client/ui/index";
import { initialsOf } from "@shared/customers/initialsOf";
import type { ReceiptsData } from "@shared/payslips/types";
import { formatCents } from "../formatCents";
import { lastMailText } from "../mailTexts";
import { monthText } from "../monthText";
import { plainName } from "@shared/payslips/plainName";
import { ReceiptPill } from "./ReceiptPill";
import styles from "../Payslips.module.css";

type Receipt = ReceiptsData["receipts"][number];
interface RowProps {
  receipt: Receipt;
  onOpen: () => void;
}

const columns = [
  { label: "Empleado" },
  { label: "Período" },
  { label: "Número" },
  { label: "Correo" },
  { label: "En mano", isRight: true },
  { label: "Estado" },
  { label: "" },
];
const netOf = ({ net }: Receipt): string => (net === null ? "Faltan datos" : formatCents(net));

const Row = ({ receipt, onOpen }: RowProps): JSX.Element => {
  const name = plainName(receipt.employeeName);
  return (
    <TableRow onClick={onOpen}>
      <TableCell isLead>
        <Avatar initials={initialsOf(name)} />
        <span class={styles.two}>
          <RowName>{name}</RowName>
          <span class={text.quieter}>{receipt.businessName}</span>
        </span>
      </TableCell>
      <TableCell class={text.num}>{monthText(receipt.month)}</TableCell>
      <TableCell class={`${text.quiet} ${text.num}`}>{receipt.number ?? "—"}</TableCell>
      <TableCell class={`${text.quiet} ${text.num}`}>{lastMailText(receipt.mail)}</TableCell>
      <TableCell isRight class={`${text.row} ${text.num}`}>
        {netOf(receipt)}
      </TableCell>
      <TableCell>
        <ReceiptPill receipt={receipt} />
      </TableCell>
      <TableCell>
        <Icon name="chevron-right" size="s" />
      </TableCell>
    </TableRow>
  );
};

const Item = ({ receipt, onOpen }: RowProps): JSX.Element => {
  const name = plainName(receipt.employeeName);
  const month = monthText(receipt.month);
  const end = (
    <span class={styles.end}>
      <span class={`${text.row} ${text.num}`}>{netOf(receipt)}</span>
      <ReceiptPill receipt={receipt} />
    </span>
  );
  return (
    <ListItem lead={<Avatar initials={initialsOf(name)} />} end={end} onClick={onOpen}>
      <span class={text.row}>{name}</span>
      <span class={text.quieter}>{receipt.number ? `${month} · N.º ${Number(receipt.number)}` : month}</span>
    </ListItem>
  );
};

export const ReceiptRows = ({ receipts }: { receipts: readonly Receipt[] }): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  const navigate = useNavigate();
  const Shown = isPhone ? Item : Row;
  const rows = receipts.map((receipt) => (
    <Shown key={receipt.id} receipt={receipt} onOpen={() => navigate(`/payslip/${receipt.id}`)} />
  ));
  return isPhone ? <List>{rows}</List> : <Table columns={columns}>{rows}</Table>;
};

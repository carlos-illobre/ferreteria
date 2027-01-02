// CU-10 RF-VE-05 RF-VE-08 RF-VE-12 RF-VE-20
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Pill, RowName, Table, TableCell, TableRow } from "@modules/ui-kit/client/ui/index";
import type { DaySale } from "@shared/sales/types";
import { useSales } from "../useSales";
import { whoText } from "../whoText";
import { MethodPill } from "./MethodPill";
import { SalesEmpty } from "./SalesEmpty";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./SalesTable.module.css";

const columns = [
  { label: "Hora" },
  { label: "Lo que llevó" },
  { label: "Pago" },
  { label: "Comprobante" },
  { label: "Total", isRight: true },
];

// A paper sale has no time: it was loaded with its day only (RF-VE-05).
const Time = ({ time }: { time: string | null }): JSX.Element =>
  time ? (
    <>{time}</>
  ) : (
    <span class={text.quieter} data-tip="Sin hora: se cargó del papel">
      —
    </span>
  );

// Loaded from paper, voided.
const Marks = ({ sale }: { sale: DaySale }): JSX.Element => (
  <>
    {!sale.time && <Pill tone="outline">En papel</Pill>}
    {!sale.time && " "}
    {sale.voidNote && <Pill tone="error">Anulada</Pill>}
  </>
);

// RF-VE-20: who sold, under what was taken, only when more than one person did that day.
const SoldBy = ({ sale }: { sale: DaySale }): JSX.Element | null =>
  useSales().sellers.value.length && sale.seller ? (
    <span class={`${text.quieter} ${styles.seller}`}>{whoText(sale)}</span>
  ) : null;

const What = ({ sale }: { sale: DaySale }): JSX.Element => (
  <>
    <RowName class={styles.what}>{sale.summary}</RowName>
    {sale.customer && <span class={text.quieter}>{sale.customer}</span>}
    {sale.customer && " "}
    <Marks sale={sale} />
    <SoldBy sale={sale} />
  </>
);

const SaleRow = ({ sale }: { sale: DaySale }): JSX.Element => {
  const { layer } = useSales();
  const strike = sale.voidNote ? styles.struck : "";
  return (
    <TableRow
      class={sale.voidNote ? styles.isVoid : undefined}
      onClick={() => (layer.value = { kind: "sale", saleId: sale.id })}
    >
      <TableCell class={`${text.num} ${text.row} ${strike}`}>
        <Time time={sale.time} />
      </TableCell>
      <TableCell>
        <What sale={sale} />
      </TableCell>
      <TableCell>
        <MethodPill method={sale.paymentMethod} />
        <span class={`${text.quieter} ${styles.under}`}>{`Comprobante ${sale.invoiceType}`}</span>
      </TableCell>
      <TableCell>
        <span class={text.quiet}>{sale.invoiceType}</span>
      </TableCell>
      <TableCell isRight class={`${text.row} ${text.num} ${strike}`}>
        {formatMoney(sale.total)}
      </TableCell>
    </TableRow>
  );
};

// Each sale of the day: a tap opens it, to void it or return products.
export const SalesTable = (): JSX.Element => {
  const sales = useSales();
  return (
    <Table
      class={styles.table}
      bodyKey={sales.listKey.value}
      columns={columns}
      empty={!sales.day.value.sales.length && <SalesEmpty />}
    >
      {sales.shown.value.map((sale) => (
        <SaleRow key={sale.id} sale={sale} />
      ))}
    </Table>
  );
};

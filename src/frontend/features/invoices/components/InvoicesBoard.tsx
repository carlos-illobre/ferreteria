// CU-15 RF-CO-04
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { devChoice } from "@lib/dev/devChoice";
import text from "@lib/theme/text.module.css";
import { Board, Icon, type BoardColumn } from "@lib/ui/index";
import { withColumnTotals } from "@domain/BoardTotals/withColumnTotals";
import type { InvoiceState, SupplierInvoice } from "@shared/invoices/types";
import { useInvoices } from "../useInvoices";
import { InvoiceCard } from "./InvoiceCard";
import { payTip } from "../payTip";
import styles from "./InvoicesBoard.module.css";

const COLUMNS: BoardColumn<InvoiceState>[] = [
  { id: "late", title: "Vencidas", icon: "clock-alert", tone: "error" },
  { id: "open", title: "Para pagar", icon: "receipt-text" },
  { id: "paid", title: "Pagadas", icon: "circle-check", tone: "success" },
];

const EMPTIES: Record<InvoiceState, JSX.Element> = {
  late: <span>Ninguna vencida</span>,
  open: (
    <>
      <span>No hay facturas para pagar</span>
      <span class={text.quieter}>Sacale una foto a cada factura que llegue.</span>
    </>
  ),
  paid: <span>Todavía no se pagó ninguna</span>,
};

const emptyOf = (column: BoardColumn<InvoiceState>): JSX.Element => (
  <>
    <Icon name={column.id === "paid" ? "receipt-text" : "circle-check"} class={styles.emptyIcon} />
    {EMPTIES[column.id]}
  </>
);

// Unpaid ones by due day, the paid ones as they come (docs/ux/maqueta invoices.html items()).
const byDue = (all: SupplierInvoice[]): SupplierInvoice[] => [
  ...all.filter((x) => x.paidDate === null).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
  ...all.filter((x) => x.paidDate !== null),
];

// ?col= (development only) is the phone mockup's «Columna (tablero)»; else the most urgent one.
const firstInvoiceColumn = (
  all: SupplierInvoice[],
  stateOf: (x: SupplierInvoice) => InvoiceState,
): InvoiceState =>
  devChoice<InvoiceState>("col", ["late", "open", "paid"]) ??
  (all.some((x) => stateOf(x) === "late") ? "late" : "open");

// «Tablero»: the same invoices, one column per state; a card to be paid only moves to «Pagadas», which
// marks it paid as «Marcar pagada» does (docs/ux/maqueta invoices.html «Vista Tablero»).
export const InvoicesBoard = (): JSX.Element => {
  const invoices = useInvoices();
  const all = invoices.all.value;
  const [column, setColumn] = useState(() => firstInvoiceColumn(all, invoices.stateOf));
  const columns = withColumnTotals({
    columns: COLUMNS,
    items: all,
    columnOf: invoices.stateOf,
    amountOf: (x) => x.total,
    emptyOf,
  });
  return (
    <Board<InvoiceState, SupplierInvoice>
      label="Facturas por estado"
      columns={columns}
      items={byDue(all)}
      idOf={(x) => x.id}
      columnOf={invoices.stateOf}
      targetsOf={(x) => (x.paidDate === null ? ["paid"] : [])}
      renderCard={(x) => <InvoiceCard invoice={x} />}
      cardClass={(x) => (x.paidDate === null ? "" : (styles.isPaid ?? ""))}
      moveTip={() => payTip}
      onMove={(id) => {
        invoices.markPaid(id);
        return true;
      }}
      onOpen={(id) => (invoices.opened.value = { id, hasIcon: true })}
      column={column}
      onColumnChange={setColumn}
    />
  );
};

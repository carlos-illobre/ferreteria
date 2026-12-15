// CU-15 RF-CO-04
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { formatMoney } from "@lib/format/formatMoney";
import { devCase } from "@lib/dev/devCase";
import { Board, Icon, type BoardColumn } from "@lib/ui/index";
import type { InvoiceState, SupplierInvoice } from "@shared/invoices/types";
import { useInvoices } from "../useInvoices";
import { InvoiceCard } from "./InvoiceCard";
import { payTip } from "../payTip";
import text from "./invoicesText.module.css";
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

const columnsOf = (
  items: SupplierInvoice[],
  stateOf: (x: SupplierInvoice) => InvoiceState,
): BoardColumn<InvoiceState>[] =>
  COLUMNS.map((column) => {
    const sum = items.filter((x) => stateOf(x) === column.id).reduce((total, x) => total + x.total, 0);
    const empty = (
      <>
        <Icon name={column.id === "paid" ? "receipt-text" : "circle-check"} class={styles.emptyIcon} />
        {EMPTIES[column.id]}
      </>
    );
    return {
      ...column,
      subtitle: sum ? formatMoney(sum) : "",
      phoneSubtitle: sum ? `Total ${formatMoney(sum)}` : "",
      empty,
    };
  });

// Unpaid ones by due day, the paid ones as they come (docs/ux/maqueta invoices.html items()).
const byDue = (all: SupplierInvoice[]): SupplierInvoice[] => [
  ...all.filter((x) => x.paidDate === null).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
  ...all.filter((x) => x.paidDate !== null),
];

const firstColumn = (all: SupplierInvoice[], stateOf: (x: SupplierInvoice) => InvoiceState): InvoiceState => {
  const asked = COLUMNS.find(({ id }) => id === devCase("col"));
  if (asked) return asked.id;
  return all.some((x) => stateOf(x) === "late") ? "late" : "open";
};

// «Tablero»: the same invoices, one column per state; a card to be paid only moves to «Pagadas», which
// marks it paid as «Marcar pagada» does (docs/ux/maqueta invoices.html «Vista Tablero»).
export const InvoicesBoard = (): JSX.Element => {
  const invoices = useInvoices();
  const all = invoices.all.value;
  const [column, setColumn] = useState(() => firstColumn(all, invoices.stateOf));
  return (
    <Board<InvoiceState, SupplierInvoice>
      label="Facturas por estado"
      columns={columnsOf(all, invoices.stateOf)}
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

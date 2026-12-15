// CU-16 RF-RE-02
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Drawer, Table, TableCell, TableRow } from "@lib/ui/index";
import { PaymentPill } from "@domain/PaymentPill/PaymentPill";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import type { StatDetail } from "../createReports";
import { useReports } from "../useReports";
import text from "./reportsText.module.css";

const titles: Record<StatDetail, string> = {
  sales: "Ventas",
  profit: "Ganancia estimada",
  result: "Resultado",
};

const columns = [
  { label: "Medio de pago" },
  { label: "Ventas", isRight: true },
  { label: "Importe", isRight: true },
];

// A summary card's detail at the side (a page on the phone): the period's sales by payment method.
export const StatDrawer = (): JSX.Element | null => {
  const { detail, report } = useReports();
  if (!detail.value) return null;
  const { range, payments } = report.value;
  return (
    <Drawer
      title={titles[detail.value]}
      subtitle={range}
      back="Reportes"
      onClose={() => (detail.value = null)}
    >
      <Table columns={columns}>
        {payments.map(({ method, name, amount, count }) => (
          <TableRow key={method}>
            <TableCell>
              <PaymentPill tone={paymentLook[method].tone}>{name}</PaymentPill>
            </TableCell>
            <TableCell isRight class={text.num}>
              {count}
            </TableCell>
            <TableCell isRight class={`${text.row} ${text.num}`}>
              {formatMoney(amount)}
            </TableCell>
          </TableRow>
        ))}
      </Table>
    </Drawer>
  );
};

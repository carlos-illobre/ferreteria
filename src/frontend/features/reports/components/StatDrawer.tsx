// CU-16 RF-RE-02
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Drawer, Table, TableCell, TableRow } from "@modules/ui-kit/client/ui/index";
import { PaymentPill } from "@domain/PaymentPill/PaymentPill";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import type { StatDetail } from "../createReports";
import { useReports } from "../useReports";
import { ProfitSteps, ResultSteps } from "./StatSteps";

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

// «Ventas»: the period's sales by payment method.
const SalesByPayment = (): JSX.Element => {
  const { payments } = useReports().report.value;
  return (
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
  );
};

const bodies: Record<StatDetail, () => JSX.Element> = {
  sales: SalesByPayment,
  profit: ProfitSteps,
  result: ResultSteps,
};

// A summary card's detail at the side (a page on the phone): how its number is made.
export const StatDrawer = (): JSX.Element | null => {
  const { detail, report } = useReports();
  if (!detail.value) return null;
  const Body = bodies[detail.value];
  return (
    <Drawer
      title={titles[detail.value]}
      subtitle={report.value.range}
      back="Atrás"
      onClose={() => (detail.value = null)}
    >
      <Body />
    </Drawer>
  );
};

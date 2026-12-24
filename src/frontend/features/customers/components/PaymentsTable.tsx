// CU-14 RF-CC-03
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Table, TableCell, TableRow } from "@modules/ui-kit/client/ui/index";
import { PaymentPill } from "@domain/PaymentPill/PaymentPill";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import { useAccount } from "../useAccount";
import text from "@modules/ui-kit/client/theme/text.module.css";

const columns = [
  { label: "Fecha" },
  { label: "Medio" },
  { label: "Lo que canceló" },
  { label: "Monto", isRight: true },
];

// RF-CC-03: what the customer paid, newest first, with what each payment paid off.
export const PaymentsTable = (): JSX.Element => (
  <Table columns={columns}>
    {useAccount().account.value.payments.map((payment, index) => (
      <TableRow key={`${payment.date}-${index}`}>
        <TableCell class={`${text.row} ${text.num}`}>{payment.date}</TableCell>
        <TableCell>
          <PaymentPill tone={paymentLook[payment.method].tone}>
            {paymentLook[payment.method].name}
          </PaymentPill>
        </TableCell>
        <TableCell class={text.quiet}>{payment.covered}</TableCell>
        <TableCell isRight class={`${text.row} ${text.num}`}>
          {formatMoney(payment.amount)}
        </TableCell>
      </TableRow>
    ))}
  </Table>
);

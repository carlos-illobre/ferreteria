// Dev gallery: the drawer, as Reportes opens a summary's detail at the side.
import type { JSX } from "preact";
import { PaymentPill, type PaymentPillProps } from "@domain/PaymentPill/PaymentPill";
import { Drawer, Table, TableCell, TableRow } from "@modules/ui-kit/client/ui/index";
import text from "./UiGallery.module.css";

// Reports: a summary card opens its detail at the side. The payment colours are a domain piece: drawn
// here only for the sample.
const rows: [PaymentPillProps["tone"], string, string, string][] = [
  ["cash", "Efectivo", "94", "$ 3.105.740"],
  ["transfer", "Mercado Pago", "54", "$ 1.798.060"],
  ["transfer", "Transferencia", "30", "$ 980.760"],
  ["card", "Débito", "25", "$ 817.300"],
  ["card", "Crédito", "22", "$ 735.570"],
  ["account", "Cuenta corriente", "22", "$ 735.570"],
];

const columns = [
  { label: "Medio de pago" },
  { label: "Ventas", isRight: true },
  { label: "Importe", isRight: true },
];

export const DrawerSample = ({ onClose }: { onClose: () => void }): JSX.Element => (
  <Drawer title="Ventas" subtitle="Diciembre" back="Reportes" onClose={onClose}>
    <Table columns={columns}>
      {rows.map(([tone, name, count, amount]) => (
        <TableRow key={name}>
          <TableCell>
            <PaymentPill tone={tone}>{name}</PaymentPill>
          </TableCell>
          <TableCell isRight class={text.num}>
            {count}
          </TableCell>
          <TableCell isRight class={`${text.row} ${text.num}`}>
            {amount}
          </TableCell>
        </TableRow>
      ))}
    </Table>
  </Drawer>
);

// CU-10 RF-VE-12
import type { JSX } from "preact";
import { Help, Pill, Toolbar } from "@modules/ui-kit/client/ui/index";
import { SaleChips } from "./SaleChips";
import { SaleCount } from "./SaleCount";

const ListHelp = (): JSX.Element => (
  <Help title="Las ventas del día" width={340}>
    <p>Cada renglón es una venta: la hora, lo que llevó, cómo pagó y el comprobante que se le dio.</p>
    <p>
      Tocá una venta para <b>anularla</b> o <b>devolver productos</b>: el producto vuelve al stock y queda
      anotado en Anomalías, con el motivo.
    </p>
    <p>
      <Pill tone="outline">En papel</Pill> marca las ventas que se anotaron en papel (por ejemplo, sin
      internet) y se cargaron después. Se cargan con el día, sin hora.
    </p>
  </Help>
);

export const SalesTools = (): JSX.Element => (
  <Toolbar count={<SaleCount />}>
    <SaleChips />
    <ListHelp />
  </Toolbar>
);

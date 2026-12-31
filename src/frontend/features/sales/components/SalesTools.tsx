// CU-10 RF-VE-12
import type { JSX } from "preact";
import { Help, Pill, Toolbar } from "@modules/ui-kit/client/ui/index";
import { PaperButton } from "./PaperButton";
import { SaleChips } from "./SaleChips";
import styles from "./SalesTools.module.css";

const ListHelp = (): JSX.Element => (
  <Help title="Las ventas del día" width={340}>
    <p>Cada renglón es una venta: la hora, lo que llevó, cómo pagó y el comprobante que se le dio.</p>
    <p>
      Tocá una venta para <b>anularla</b> o <b>devolver productos</b>: el producto vuelve al stock y queda
      anotado en Actividad, con el motivo.
    </p>
    <p>
      <b>Cargar ventas en papel</b> suma juntas las que se anotaron en el cuaderno en un día (por ejemplo, sin
      luz), a mano o desde una foto. <Pill tone="outline">En papel</Pill> marca esas ventas: van con el día,
      sin hora.
    </p>
  </Help>
);

// Each filter says how many it has: no count of its own.
export const SalesTools = (): JSX.Element => (
  <div class={styles.tools}>
    <Toolbar>
      <SaleChips />
      <ListHelp />
    </Toolbar>
    <PaperButton />
  </div>
);

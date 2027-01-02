// CU-10 RF-VE-09 RF-VE-13 RF-US-22
import type { JSX } from "preact";
import { Card, CardBody, CountUp, Help, Hero } from "@modules/ui-kit/client/ui/index";
import { expectedTotal } from "@shared/sales/cashTotals";
import type { SalesDay } from "@shared/sales/types";
import { hasCashButton } from "../hasCashButton";
import { useSales } from "../useSales";
import { useChange } from "../useChange";
import { ByMethod } from "./ByMethod";
import { CashButton } from "./CashButton";
import { CashNotes } from "./CashNotes";
import { CashBoxHead } from "./CashBoxHead";
import { BoxHours } from "./BoxHours";
import styles from "./CashBox.module.css";

const BoxHelp = (): JSX.Element => (
  <Help title="Cómo se cierra la caja" width={360}>
    <p>
      La caja compara <b>lo que debería haber</b> (lo cobrado menos lo devuelto en cada medio de pago) con{" "}
      <b>lo que contás</b> al final del día.
    </p>
    <ol>
      <li>Contá el efectivo del cajón.</li>
      <li>Mirá en Mercado Pago, el banco y el posnet cuánto entró, y restale lo que devolviste.</li>
      <li>
        Escribí cada número y tocá <b>Cerrar la caja</b>.
      </li>
    </ol>
    <p>
      Si nadie la abre, se abre sola con la primera venta. Si nadie la cierra, se cierra sola con la primera
      venta de otro día, <b>sin contar la plata</b>: queda en Anomalías y se puede contar después.
    </p>
    <p>Si algo no coincide no pasa nada malo: la diferencia queda anotada en Anomalías para revisarla.</p>
  </Help>
);

// Closed, there is nothing left to say.
const hintOf = ({ opening, close, uncounted }: SalesDay): string | undefined => {
  if (!opening) return "Si no, se abre sola con la primera venta";
  if (uncounted) return "Falta contar la plata de ese día";
  return close ? undefined : "Se cierra una vez por día, al terminar";
};

// The cash register of the day: its state, what should be in it by payment method, the sales by
// hour and the button to open or close it, which stays in sight while the rest scrolls.
export const CashBox = (): JSX.Element => {
  const day = useSales().day.value;
  const change = useChange();
  const foot = {
    foot: <CashButton />,
    footHint: hintOf(day),
  };
  return (
    <Card tag="aside" isFill isPop isFootStacked {...(hasCashButton(day) && foot)}>
      <CardBody gap="s4" isScroll class={styles.body}>
        <CashBoxHead />
        <Hero
          label="Tendría que haber"
          help={<BoxHelp />}
          note="Lo cobrado, menos lo devuelto, más el cambio del inicio"
        >
          <CountUp value={expectedTotal(day, change)} />
        </Hero>
        <CashNotes />
        <ByMethod />
        <BoxHours />
      </CardBody>
    </Card>
  );
};

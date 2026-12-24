// CU-03 RF-AN-01 RF-AN-02 RF-AN-04
import type { JSX } from "preact";
import { Button, Columns, Fill, Help } from "@modules/ui-kit/client/ui/index";
import { useAnomalies } from "../useAnomalies";
import { AnomalyList } from "./AnomalyList";
import { AnomalySide } from "./AnomalySide";
import { KindChips } from "./KindChips";
import { SinceSelect } from "./SinceSelect";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AnomaliesDesktop.module.css";

const WhatHelp = (): JSX.Element => (
  <Help title="Qué es una anomalía" width={360}>
    <p>
      Una <b>anomalía</b> es algo que salió distinto de lo esperado: un precio de factura que no coincide con
      el pedido, un conteo que no da, una copia de seguridad que falló, un error de la aplicación o un pedido
      sospechoso.
    </p>
    <p>
      Nada se frena: la venta o la compra se hace igual. Acá quedan anotadas para que alguien las mire con
      calma. Ves solo las que tus permisos dejan ver.
    </p>
    <p>Las más nuevas y las que necesitan algo de vos van primero.</p>
  </Help>
);

// In the header: show or hide the reviewed ones.
const DoneButton = (): JSX.Element => {
  const store = useAnomalies();
  return (
    <Fill name="head-actions">
      <Button variant="soft" icon="history" onClick={() => void store.toggleDone()}>
        {store.isDoneShown.value ? "Ocultar las revisadas" : "Ver las revisadas"}
      </Button>
    </Fill>
  );
};

const Count = (): JSX.Element => {
  // S5 SRV-10: over the whole set the filters leave, not only the page loaded.
  const count = useAnomalies().listCount.value;
  return <span class={`${text.quiet} ${styles.count}`}>{count ? `${count} en la lista` : ""}</span>;
};

// The computer: the list with its filters on the left (the kinds in one row; the date and how many, under them); the open anomaly, always in sight, on the right.
export const AnomaliesDesktop = (): JSX.Element => (
  <>
    <Columns side={<AnomalySide />} sideWidth="400px" mainRows="auto minmax(0, 1fr)">
      <div class={styles.tools}>
        <KindChips />
        <div class={styles.row}>
          <WhatHelp />
          <Count />
          <SinceSelect />
        </div>
      </div>
      <AnomalyList />
    </Columns>
    <DoneButton />
  </>
);

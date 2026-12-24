// CU-03 RF-LP-02 RNF-31
import type { JSX } from "preact";
import { Button, Notice } from "@modules/ui-kit/client/ui/index";
import type { NoAutoRequest } from "../createAnomalies";
import styles from "./AnomalyDetail.module.css";

const texts: Record<NoAutoRequest, [string, string]> = {
  notConfigured: ["El pedido automático no está configurado.", "Bajá la muestra y pasásela"],
  failed: [
    "No se pudo hacer el pedido automático.",
    "Probá otra vez más tarde, o bajá la muestra y pasásela",
  ],
};

// The new parser could not be asked automatically: the sample goes by hand to whoever writes the parsers, and the
// sheet waits with the prices as they were.
export const SampleNotice = (props: { why: NoAutoRequest; onDownload: () => void }): JSX.Element => (
  <div key={props.why} class={`${styles.sample} ${styles.swap}`}>
    <Notice tone="urgent" icon="cloud-off">
      <b>{texts[props.why][0]}</b> {texts[props.why][1]} a quien arma los lectores. Mientras tanto, la
      planilla queda pendiente y siguen los precios de antes.
    </Notice>
    <Button variant="soft" icon="download" onClick={props.onDownload}>
      Bajar la muestra
    </Button>
  </div>
);
